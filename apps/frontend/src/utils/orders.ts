import type { Order } from '../types/models';

/** Numéro du devis D-Solar ERP ; à défaut, référence courte du site. */
export const orderLabel = (order: Order): string =>
  order.erpNumber ?? `#${order.id.slice(0, 8).toUpperCase()}`;
