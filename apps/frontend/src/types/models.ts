export type UserRole = 'client' | 'admin' | 'vendor';

export type AuthUser = {
  sub: string;
  email: string;
  role: UserRole;
  firstName?: string;
  lastName?: string;
  country?: string | null;
  phone?: string | null;
  addresses?: UserAddress[];
};

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

export type PaginationMeta = {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type PaginatedResult<T> = {
  data: T[];
  meta: PaginationMeta;
};

export type ProductCategory = string;
export type ProductFamily = 'solar' | 'agricultural' | 'plumbing' | 'electricity';

export type ProductSpec = {
  label: string;
  value: string;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  category: ProductCategory;
  family: ProductFamily;
  price: number;
  wattage: number;
  stock: number;
  /** Le public ne reçoit pas la quantité, seulement la disponibilité. */
  inStock: boolean;
  image: string | null;
  pdfUrl: string | null;
  specs: ProductSpec[];
  isApproved: boolean;
  /** La fiche vient de D-Solar ERP : ses champs ne se modifient pas ici. */
  erpSynced?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type ProductQueryParams = {
  page?: number;
  limit?: number;
  search?: string;
  category?: ProductCategory;
  family?: ProductFamily;
  minWattage?: number;
  maxPrice?: number;
};

export type ProductPayload = {
  name: string;
  description: string;
  category: ProductCategory;
  price: number;
  wattage: number;
  stock: number;
  imageUrl?: string;
  pdfUrl?: string;
  specs?: ProductSpec[];
};

export type Realisation = {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  publicId: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
};

export type RealisationPayload = {
  title: string;
  description: string;
  videoUrl: string;
  publicId?: string;
  isPublished?: boolean;
};

export type RealisationQueryParams = {
  page?: number;
  limit?: number;
  search?: string;
};

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type OrderItem = {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  taxRate?: number;
};

export type OrderCustomer = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  phone: string | null;
  country?: string | null;
};

export type Order = {
  id: string;
  customerId: string;
  customer: OrderCustomer | null;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  erpNumber: string | null;
  erpInvoiceNumber: string | null;
  shippingAddress: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
};

export type OrderQueryParams = {
  page?: number;
  limit?: number;
};

export type CreateOrderPayload = {
  items: Array<{ productId: string; quantity: number }>;
  shippingAddress?: string;
};

export type UserProfile = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  country: string | null;
  phone: string | null;
  addresses: UserAddress[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type UserAddress = {
  id?: string;
  label: string;
  line1: string;
  line2?: string;
  city?: string;
  region?: string;
  country?: string;
  phone?: string;
  isDefault?: boolean;
};

export type UserQueryParams = {
  page?: number;
  limit?: number;
};

export type UpdateProfilePayload = {
  firstName?: string;
  lastName?: string;
  country?: string;
  phone?: string;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type RegisterPayload = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: 'client';
  country?: string;
  phone?: string;
};

export type ReviewAuthor = {
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
};

export type Review = {
  id: string;
  productId: string;
  authorId: string;
  author: ReviewAuthor | null;
  rating: number;
  comment: string;
  createdAt: string;
};

export type ReviewPayload = {
  rating: number;
  comment: string;
};
