import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString } from 'class-validator';

export class UpdateCompanySettingsDto {
  @IsOptional()
  @IsString({ message: 'La raison sociale doit être un texte.' })
  legalName?: string;

  @IsOptional()
  @IsString({ message: 'Le nom affiché doit être un texte.' })
  displayName?: string;

  @IsOptional()
  @IsString({ message: 'La première ligne d’adresse doit être un texte.' })
  addressLine1?: string;

  @IsOptional()
  @IsString({ message: 'La deuxième ligne d’adresse doit être un texte.' })
  addressLine2?: string;

  @IsOptional()
  @IsString({ message: 'Le libellé de la carte doit être un texte.' })
  locationLabel?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'La latitude doit être un nombre.' })
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'La longitude doit être un nombre.' })
  longitude?: number;

  @IsOptional()
  @IsString({ message: 'Le capital doit être un texte.' })
  capital?: string;

  @IsOptional()
  @IsString({ message: 'Le téléphone doit être un texte.' })
  phone?: string;

  @IsOptional()
  @IsString({ message: 'Le numéro WhatsApp doit être un texte.' })
  whatsapp?: string;

  @IsOptional()
  @IsString({ message: 'L’adresse e-mail doit être un texte.' })
  email?: string;

  @IsOptional()
  @IsString({ message: 'Le NINEA doit être un texte.' })
  ninea?: string;

  @IsOptional()
  @IsString({ message: 'Le registre de commerce doit être un texte.' })
  rc?: string;
}
