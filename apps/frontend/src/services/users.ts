import { api } from '../lib/axios';
import type {
  UserAddress,
  UserProfile,
} from '../types/models';
import { asApiRecord } from '../utils/api';

const normalizeUser = (raw: unknown): UserProfile => {
  const record = asApiRecord(raw);

  return {
    id: String(record.id ?? ''),
    firstName: String(record.firstName ?? ''),
    lastName: String(record.lastName ?? ''),
    email: String(record.email ?? ''),
    role: String(record.role ?? 'client') as UserProfile['role'],
    country: typeof record.country === 'string' ? record.country : null,
    phone: typeof record.phone === 'string' ? record.phone : null,
    addresses: Array.isArray(record.addresses)
      ? record.addresses.map((item) => {
          const address = asApiRecord(item);
          return {
            id: typeof address.id === 'string' ? address.id : undefined,
            label: String(address.label ?? ''),
            line1: String(address.line1 ?? ''),
            line2: typeof address.line2 === 'string' ? address.line2 : '',
            city: typeof address.city === 'string' ? address.city : '',
            region: typeof address.region === 'string' ? address.region : '',
            country: typeof address.country === 'string' ? address.country : '',
            phone: typeof address.phone === 'string' ? address.phone : '',
            isDefault: Boolean(address.isDefault),
          };
        })
      : [],
    isActive: Boolean(record.isActive ?? true),
    createdAt: String(record.createdAt ?? ''),
    updatedAt: String(record.updatedAt ?? ''),
  };
};

export const updateMyAddresses = async (
  addresses: UserAddress[],
): Promise<UserProfile> => {
  const { data } = await api.patch('/users/me/addresses', { addresses });
  return normalizeUser(data);
};

