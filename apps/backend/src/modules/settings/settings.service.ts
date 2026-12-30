import { Injectable } from '@nestjs/common';
import { CompanySettings } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { COMPANY } from '../../shared/constants/company.constant';
import { UpdateCompanySettingsDto } from './dto/update-company-settings.dto';

const SETTINGS_ID = 'default';

const defaultSettings = {
  id: SETTINGS_ID,
  legalName: COMPANY.legalName,
  displayName: COMPANY.displayName,
  addressLine1: COMPANY.addressLine1,
  addressLine2: COMPANY.addressLine2,
  locationLabel: COMPANY.locationLabel,
  latitude: COMPANY.coordinates.lat,
  longitude: COMPANY.coordinates.lng,
  capital: COMPANY.capital,
  phone: COMPANY.phone,
  whatsapp: COMPANY.whatsapp,
  email: COMPANY.email,
  ninea: COMPANY.ninea,
  rc: COMPANY.rc,
  // Colonnes obligatoires en base ; les règlements se font dans D-Solar ERP.
  bankName: '',
  bankCode: '',
  branchCode: '',
  accountNumber: '',
  ribKey: '',
  iban: '',
  bic: '',
  swift: '',
  bankAccount: '',
};

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getCompanySettings() {
    const settings = await this.prisma.companySettings.upsert({
      where: { id: SETTINGS_ID },
      update: {},
      create: defaultSettings,
    });

    return this.serialize(settings);
  }

  async updateCompanySettings(dto: UpdateCompanySettingsDto) {
    await this.getCompanySettings();

    const settings = await this.prisma.companySettings.update({
      where: { id: SETTINGS_ID },
      data: dto,
    });

    return this.serialize(settings);
  }

  private serialize(settings: CompanySettings) {
    return {
      legalName: settings.legalName,
      displayName: settings.displayName,
      addressLine1: settings.addressLine1,
      addressLine2: settings.addressLine2,
      locationLabel: settings.locationLabel,
      coordinates: {
        lat: settings.latitude,
        lng: settings.longitude,
      },
      capital: settings.capital,
      phone: settings.phone,
      whatsapp: settings.whatsapp,
      email: settings.email,
      ninea: settings.ninea,
      rc: settings.rc,
      updatedAt: settings.updatedAt,
    };
  }
}
