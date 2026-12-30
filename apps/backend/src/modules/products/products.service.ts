import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, Product } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { PaginatedResponse } from "../../shared/pagination/paginated-response";
import { ProductQueryDto } from "./dto/product-query.dto";
import { SyncErpProductDto } from './dto/sync-erp-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async erpSyncHealth(): Promise<{ ready: true; version: 1; taxRate: true }> {
    await Promise.all([
      this.prisma.product.findFirst({
        select: { id: true, sku: true },
      }),
      this.prisma.productCategoryOption.findFirst({ select: { id: true } }),
    ]);
    return { ready: true, version: 1, taxRate: true };
  }

  async syncErpProduct(id: string, dto: SyncErpProductDto) {
    const category = this.normalizeCategory(dto.category);
    const sku = dto.sku?.trim() || null;
    const data = {
      ...(dto.sku === undefined ? {} : { sku }),
      name: dto.name,
      description: dto.description,
      category,
      ...(dto.family === undefined ? {} : { family: dto.family }),
      price: new Prisma.Decimal(dto.price),
      wattage: dto.wattage,
      stock: Math.max(0, dto.stock - (await this.unreservedQuantity(id, sku))),
      ...(dto.imageUrl === undefined ? {} : { imageUrl: dto.imageUrl }),
      ...(dto.pdfUrl === undefined ? {} : { pdfUrl: dto.pdfUrl }),
      ...(dto.specs === undefined
        ? {}
        : { specs: dto.specs as unknown as Prisma.InputJsonValue }),
      isApproved: dto.isApproved,
      ...(dto.taxRate === undefined ? {} : { taxRate: dto.taxRate }),
      erpSyncedAt: new Date(),
    };

    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.productCategoryOption.upsert({
          where: { name: category },
          update: {},
          create: { name: category },
        });

        const identityMatches = await tx.product.findMany({
          where: {
            OR: [{ id }, ...(sku ? [{ sku }] : [])],
          },
          select: { id: true },
          take: 2,
        });

        if (identityMatches.length > 1) {
          throw new ConflictException(
            `Le produit ERP ${id} correspond à plusieurs produits du catalogue. Vérifiez les références avant la synchronisation.`,
          );
        }

        let existing = identityMatches[0] ?? null;
        if (!existing) {
          const legacyMatches = await tx.product.findMany({
            where: {
              name: { equals: dto.name, mode: "insensitive" },
              category,
              wattage: dto.wattage,
              sku: null,
            },
            select: { id: true },
            take: 2,
          });

          if (legacyMatches.length > 1) {
            throw new ConflictException(
              `Plusieurs produits historiques correspondent à « ${dto.name} ». Aucun doublon n’a été créé; vérifiez le catalogue.`,
            );
          }
          existing = legacyMatches[0] ?? null;
        }

        if (existing) {
          const product = await tx.product.update({
            where: { id: existing.id },
            data,
          });
          return { id, productId: product.id, sku: product.sku };
        }

        const product = await tx.product.create({
          data: {
            id,
            sku,
            name: dto.name,
            description: dto.description,
            category,
            family: dto.family ?? 'solar',
            price: new Prisma.Decimal(dto.price),
            wattage: dto.wattage,
            stock: dto.stock,
            imageUrl: dto.imageUrl ?? null,
            pdfUrl: dto.pdfUrl ?? null,
            specs: (dto.specs ?? []) as unknown as Prisma.InputJsonValue,
            isApproved: dto.isApproved,
            taxRate: dto.taxRate ?? null,
            erpSyncedAt: new Date(),
          },
        });
        return { id, productId: product.id, sku: product.sku };
      });
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== "P2002"
      ) {
        throw error;
      }

      // A concurrent ERP/manual save may claim the SKU after the transaction's
      // lookup. Reuse that unique row instead of creating a duplicate or
      // failing the whole catalog run.
      const productWithId = await this.prisma.product.findUnique({
        where: { id },
        select: { id: true, sku: true },
      });
      if (productWithId) {
        const product = await this.prisma.product.update({
          where: { id: productWithId.id },
          data,
        });
        return { id, productId: product.id, sku: product.sku };
      }

      if (sku) {
        const productWithSku = await this.prisma.product.findUnique({
          where: { sku },
          select: { id: true },
        });
        if (productWithSku) {
          const product = await this.prisma.product.update({
            where: { id: productWithSku.id },
            data,
          });
          return { id, productId: product.id, sku: product.sku };
        }
      }

      throw error;
    }
  }

  /** Quantités commandées ici mais pas encore réservées par l'ERP. */
  private async unreservedQuantity(id: string, sku: string | null): Promise<number> {
    const product = await this.prisma.product.findFirst({
      where: { OR: [{ id }, ...(sku ? [{ sku }] : [])] },
      select: { id: true },
    });
    if (!product) return 0;
    const orders = await this.prisma.order.findMany({
      where: { status: { in: ['pending', 'paid'] }, erpReserved: false, erpReference: { not: null } },
      select: { items: true },
    });
    return orders
      .flatMap((order) => order.items as { productId: string; quantity: number }[])
      .filter((item) => item.productId === product.id)
      .reduce((sum, item) => sum + item.quantity, 0);
  }

  async findAll(
    query: ProductQueryDto = {},
  ): Promise<PaginatedResponse<Omit<Product, 'stock'>>> {
    const result = await this.findAllWithStock(query);
    return {
      ...result,
      data: result.data.map(({ stock: _stock, ...product }) => product),
    };
  }

  private async findAllWithStock(
    query: ProductQueryDto,
  ): Promise<PaginatedResponse<Product>> {
    const where = this.buildPublicProductsWhere(query);
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        pageSize: limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<Omit<Product, 'stock'>> {
    const product = await this.prisma.product.findFirst({
      where: { id, isApproved: true },
    });
    if (!product) throw new NotFoundException('Produit introuvable.');

    const { stock: _stock, ...publicProduct } = product;
    return publicProduct;
  }

  async findCategories(): Promise<string[]> {
    const usedCategories = await this.prisma.product.findMany({
      distinct: ['category'],
      orderBy: { category: 'asc' },
      select: { category: true },
    });

    let savedCategories: Array<{ name: string }> = [];
    try {
      savedCategories = await this.prisma.productCategoryOption.findMany({
        orderBy: { name: 'asc' },
        select: { name: true },
      });
    } catch (error) {
      console.error('[ProductsService] Unable to load saved category options', error);
    }

    return Array.from(
      new Set(
        [...savedCategories.map((item) => item.name), ...usedCategories.map((item) => item.category)]
          .map((value) => value.trim())
          .filter(Boolean),
      ),
    ).sort((a, b) => a.localeCompare(b, 'fr'));
  }

  private buildPublicProductsWhere(
    query: ProductQueryDto,
  ): Prisma.ProductWhereInput {
    return {
      isApproved: true,
      ...(query.search ? {
        name: { contains: query.search, mode: Prisma.QueryMode.insensitive }
      } : {}),
      category: query.category ? this.normalizeCategory(query.category) : undefined,
      family: query.family,
      wattage:
        typeof query.minWattage === "number"
          ? { gte: query.minWattage }
          : undefined,
      price:
        typeof query.maxPrice === "number"
          ? { lte: new Prisma.Decimal(query.maxPrice) }
          : undefined,
    };
  }

  private normalizeCategory(category: string): string {
    const normalized = category.trim();
    if (!normalized) {
      throw new BadRequestException('Category is required');
    }
    return normalized;
  }

}
