import { api } from '../lib/axios';
import type {
  CreateOrderPayload,
  Order,
  OrderQueryParams,
  PaginatedResult,
  PaginationMeta,
} from '../types/models';
import { asApiRecord } from '../utils/api';

const normalizeOrder = (raw: unknown): Order => {
  const record = asApiRecord(raw);
  const customer = asApiRecord(record.customer);

  return {
    id: String(record.id ?? ''),
    customerId: String(record.customerId ?? ''),
    customer: record.customer
      ? {
          id: String(customer.id ?? ''),
          firstName: String(customer.firstName ?? ''),
          lastName: String(customer.lastName ?? ''),
          email: String(customer.email ?? ''),
          role: String(customer.role ?? 'client') as NonNullable<Order['customer']>['role'],
          phone: typeof customer.phone === 'string' ? customer.phone : null,
          country: typeof customer.country === 'string' ? customer.country : null,
        }
      : null,
    items: Array.isArray(record.items)
      ? record.items.map((item) => {
          const itemRecord = asApiRecord(item);
          return {
            productId: String(itemRecord.productId ?? ''),
            name: String(itemRecord.name ?? 'Produit'),
            quantity: Number(itemRecord.quantity ?? 0),
            unitPrice: Number(itemRecord.unitPrice ?? 0),
            ...(itemRecord.taxRate === undefined ? {} : { taxRate: Number(itemRecord.taxRate) }),
          };
        })
      : [],
    totalAmount: Number(record.totalAmount ?? 0),
    status: String(record.status ?? 'pending') as Order['status'],
    erpNumber: typeof record.erpNumber === 'string' ? record.erpNumber : null,
    erpInvoiceNumber: typeof record.erpInvoiceNumber === 'string' ? record.erpInvoiceNumber : null,
    shippingAddress:
      typeof record.shippingAddress === 'string' ? record.shippingAddress : null,
    createdAt: String(record.createdAt ?? ''),
    updatedAt: String(record.updatedAt ?? ''),
  };
};

const normalizeMeta = (
  raw: unknown,
  fallbackPage: number,
  fallbackPageSize: number,
  total: number,
): PaginationMeta => {
  const record = asApiRecord(raw);
  const normalizedTotal = Number(record.total ?? total);
  const normalizedPageSize = Number(record.pageSize ?? fallbackPageSize);
  const computedTotalPages =
    normalizedPageSize > 0
      ? Math.max(1, Math.ceil(normalizedTotal / normalizedPageSize))
      : 1;

  return {
    total: normalizedTotal,
    page: Number(record.page ?? fallbackPage),
    pageSize: normalizedPageSize,
    totalPages: Number(record.totalPages ?? computedTotalPages),
  };
};

export const createOrder = async (payload: CreateOrderPayload): Promise<Order> => {
  // L'ERP peut sortir de veille au moment de la commande.
  const { data } = await api.post('/orders', payload, { timeout: 90_000 });
  return normalizeOrder(data);
};

export const fetchMyOrders = async (
  params: OrderQueryParams = {},
): Promise<PaginatedResult<Order>> => {
  const { data } = await api.get('/orders/mine', { params });
  const items = Array.isArray(data?.data) ? data.data.map(normalizeOrder) : [];
  const fallbackPage = params.page ?? 1;
  const fallbackPageSize = params.limit ?? (items.length || 20);

  return {
    data: items,
    meta: normalizeMeta(data?.meta, fallbackPage, fallbackPageSize, items.length),
  };
};

/** Devis, puis facture : le PDF est celui de D-Solar ERP. */
export const downloadOrderDocument = async (order: Order): Promise<void> => {
  const { data } = await api.get(`/orders/${order.id}/document`, { responseType: 'blob', timeout: 90_000 });
  const url = URL.createObjectURL(data as Blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${order.erpInvoiceNumber ?? order.erpNumber ?? 'commande'}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
};
