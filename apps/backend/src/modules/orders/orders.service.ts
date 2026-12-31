import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Order, Prisma, Product, User } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../../shared/interfaces/authenticated-user.interface';
import { UserRole } from '../../shared/enums/user-role.enum';
import { customerSelect } from '../../shared/security/user-selects';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateOrderDto, OrderItemDto } from './dto/create-order.dto';
import { ErpOrderState, ErpOrdersClient } from './erp-orders.client';

export type OrderItem = {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  taxRate?: number;
};

const REFRESH_MS = 10 * 60 * 1000;
const include = { customer: { select: customerSelect } } satisfies Prisma.OrderInclude;
// Commandes encore suivies dans l'ERP : la facture peut y être émise après la livraison.
const OPEN = {
  erpReference: { not: null },
  OR: [{ status: { in: ['pending', 'paid', 'shipped'] } }, { status: 'delivered', erpInvoiceNumber: null }],
} satisfies Prisma.OrderWhereInput;

/**
 * Le site prend la commande ; D-Solar ERP la valide, la livre et la facture.
 * Statut et facture affichés ici viennent toujours de l'ERP.
 */
@Injectable()
export class OrdersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrdersService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly prisma: PrismaService,
    private readonly erp: ErpOrdersClient,
    private readonly notifications: NotificationsService,
  ) {}

  onModuleInit() {
    if (!this.erp.configured) {
      this.logger.warn('ERP_API_URL / ERP_SITE_KEY absents : les commandes sont refusées.');
      return;
    }
    this.timer = setInterval(() => void this.synchronizeOpenOrders(), REFRESH_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  async findMine(userId: string, page = 1, pageSize = 20) {
    const where = { customerId: userId };
    const query = () =>
      this.prisma.order.findMany({ where, include, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize });
    const total = await this.prisma.order.count({ where });
    let data = await query();
    if (this.erp.configured) {
      const open = await this.prisma.order.findMany({ where: { ...OPEN, id: { in: data.map(({ id }) => id) } } });
      await Promise.all(open.map((order) => this.refresh(order)));
      data = await query();
    }
    return { data, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) || 1 } };
  }

  async create(userId: string, dto: CreateOrderDto) {
    const customer = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!customer) throw new NotFoundException('Compte introuvable.');
    const lines = await this.checkItems(dto.items);
    const items: OrderItem[] = lines.map(({ product, quantity }) => ({
      productId: product.id,
      name: product.name,
      quantity,
      unitPrice: Number(product.price),
      ...(product.taxRate === null ? {} : { taxRate: product.taxRate }),
    }));
    const { order, taken } = await this.save(userId, items, dto.shippingAddress);

    try {
      await this.send(order, customer, lines);
    } catch (error) {
      // Refusée ou non reçue par l'ERP : la commande n'existe pas.
      await this.discard(order.id, taken);
      throw error;
    }

    const saved = await this.prisma.order.findUniqueOrThrow({ where: { id: order.id }, include });
    await this.notifications.notifyOrderCreated({
      orderId: saved.id,
      reference: saved.erpNumber ?? `#${saved.id.slice(0, 8).toUpperCase()}`,
      customerId: customer.id,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      customerName: `${customer.firstName} ${customer.lastName}`.trim(),
      amount: Number(saved.totalAmount),
      items,
      shippingAddress: saved.shippingAddress,
    });
    return saved;
  }

  /** Devis de l'ERP, puis facture dès qu'elle est émise. */
  async document(id: string, actor: AuthenticatedUser): Promise<Buffer> {
    const order = await this.prisma.order.findUnique({ where: { id }, select: { customerId: true, erpReference: true } });
    const allowed = order && (order.customerId === actor.sub || actor.role === UserRole.ADMIN);
    if (!allowed || !order.erpReference) throw new NotFoundException('Document introuvable.');
    return this.erp.document(order.erpReference);
  }

  async synchronizeOpenOrders(): Promise<void> {
    const orders = await this.prisma.order.findMany({ where: OPEN, orderBy: { updatedAt: 'asc' }, take: 100 });
    for (const order of orders) await this.refresh(order);
  }

  private async refresh(order: Order): Promise<void> {
    if (!order.erpReference) return;
    try {
      await this.prisma.order.update({ where: { id: order.id }, data: fromErp(await this.erp.status(order.erpReference)) });
    } catch (error) {
      // L'ERP momentanément absent ne doit pas empêcher de consulter ses commandes.
      this.logger.warn(`Commande ${order.id} non actualisée : ${String(error)}`);
    }
  }

  private async send(order: Order, customer: User, lines: { product: Product; quantity: number }[]) {
    const state = await this.erp.send({
      siteOrderId: order.id,
      customer: {
        name: `${customer.firstName} ${customer.lastName}`.trim(),
        email: customer.email,
        phone: customer.phone,
        address: order.shippingAddress,
      },
      lines: lines.map(({ product, quantity }) => ({
        sku: product.sku ?? product.id,
        quantity,
        unitPriceTtc: Number(product.price),
      })),
    });
    await this.prisma.order.update({ where: { id: order.id }, data: fromErp(state) });
  }

  private save(customerId: string, items: OrderItem[], shippingAddress?: string) {
    return this.prisma.$transaction(async (tx) => {
      // La condition « stock >= quantité » est évaluée par la base : deux
      // commandes simultanées ne peuvent pas vendre la même unité.
      const taken: OrderItem[] = [];
      for (const item of items) {
        const { count } = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (count) taken.push(item);
        else if (await tx.product.count({ where: { id: item.productId, stock: { gt: 0 } } })) {
          throw new BadRequestException(`Stock insuffisant pour ${item.name}`);
        }
        // Sinon l'article est épuisé : commande sur devis, rien à retirer du stock.
      }
      const order = await tx.order.create({
        data: {
          customerId,
          items: items as unknown as Prisma.InputJsonValue,
          totalAmount: items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
          paymentMethod: '',
          shippingAddress: shippingAddress ?? null,
        },
      });
      return { order, taken };
    });
  }

  private async discard(orderId: string, taken: OrderItem[]) {
    await this.prisma.$transaction([
      this.prisma.order.delete({ where: { id: orderId } }),
      ...taken.map((item) =>
        this.prisma.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } }),
      ),
    ]);
  }

  private async checkItems(items: OrderItemDto[]) {
    const ids = items.map((item) => item.productId);
    if (new Set(ids).size !== ids.length) throw new BadRequestException('Un produit figure deux fois dans la commande.');
    const products = await this.prisma.product.findMany({ where: { id: { in: ids } } });
    return items.map(({ productId, quantity }) => {
      const product = products.find((item) => item.id === productId);
      if (!product || !product.isApproved) throw new NotFoundException('Un produit du panier n’est plus en vente.');
      if (product.category.toLowerCase() === 'kit') {
        throw new BadRequestException(`Le kit ${product.name} est disponible uniquement sur devis.`);
      }
      // Un article épuisé se commande sur devis ; un stock partiel ne couvre pas la demande.
      if (product.stock > 0 && product.stock < quantity) {
        throw new BadRequestException(`Stock insuffisant pour ${product.name}`);
      }
      return { product, quantity };
    });
  }
}

function fromErp(state: ErpOrderState): Prisma.OrderUpdateInput {
  return {
    erpReference: state.reference,
    erpNumber: state.number,
    erpReserved: state.reserved,
    erpInvoiceNumber: state.invoiceNumber,
    paymentStatus: state.paymentStatus,
    status: state.status,
  };
}
