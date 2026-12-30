import { COMPANY } from '../constants/company';
import { api } from '../lib/axios';
import { asApiRecord } from '../utils/api';

export type CompanySettings = {
  legalName: string;
  displayName: string;
  addressLine1: string;
  addressLine2: string;
  locationLabel: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  capital: string;
  phone: string;
  whatsapp: string;
  email: string;
  ninea: string;
  rc: string;
};

export type CompanySettingsPayload = Partial<Omit<CompanySettings, 'coordinates'>> & {
  coordinates?: Partial<CompanySettings['coordinates']>;
};

const normalizeCompanySettings = (raw: unknown): CompanySettings => {
  const record = asApiRecord(raw);
  const coordinates = asApiRecord(record.coordinates);

  return {
    legalName: String(record.legalName ?? COMPANY.legalName),
    displayName: String(record.displayName ?? COMPANY.displayName),
    addressLine1: String(record.addressLine1 ?? COMPANY.addressLine1),
    addressLine2: String(record.addressLine2 ?? COMPANY.addressLine2),
    locationLabel: String(record.locationLabel ?? COMPANY.locationLabel),
    coordinates: {
      lat: Number(coordinates.lat ?? COMPANY.coordinates.lat),
      lng: Number(coordinates.lng ?? COMPANY.coordinates.lng),
    },
    capital: String(record.capital ?? COMPANY.capital),
    phone: String(record.phone ?? COMPANY.phone),
    whatsapp: String(record.whatsapp ?? COMPANY.whatsapp),
    email: String(record.email ?? COMPANY.email),
    ninea: String(record.ninea ?? COMPANY.ninea),
    rc: String(record.rc ?? COMPANY.rc),
  } as CompanySettings;
};

const toApiPayload = (payload: CompanySettingsPayload) => {
  const { coordinates, ...rest } = payload;

  return {
    ...rest,
    ...(coordinates?.lat !== undefined ? { latitude: Number(coordinates.lat) } : {}),
    ...(coordinates?.lng !== undefined ? { longitude: Number(coordinates.lng) } : {}),
  };
};

export const fetchCompanySettings = async (): Promise<CompanySettings> => {
  const { data } = await api.get('/settings/company');
  return normalizeCompanySettings(data);
};

export const updateCompanySettings = async (
  payload: CompanySettingsPayload,
): Promise<CompanySettings> => {
  const { data } = await api.patch('/settings/company', toApiPayload(payload));
  return normalizeCompanySettings(data);
};
