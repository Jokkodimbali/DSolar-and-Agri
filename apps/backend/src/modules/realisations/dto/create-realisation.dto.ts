import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateRealisationDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString({ message: 'Le titre doit être un texte.' })
  @MinLength(3, { message: 'Le titre doit contenir au moins 3 caractères.' })
  @MaxLength(160, { message: 'Le titre est trop long.' })
  title!: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString({ message: 'La description doit être un texte.' })
  @MinLength(10, { message: 'La description doit contenir au moins 10 caractères.' })
  description!: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString({ message: "L'URL de la vidéo doit être un texte." })
  @MinLength(8, { message: "L'URL de la vidéo est obligatoire." })
  videoUrl!: string;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString({ message: 'L’identifiant de la vidéo doit être un texte.' })
  publicId?: string;

  @IsOptional()
  @IsBoolean({ message: 'Le statut de publication doit être un booléen.' })
  isPublished?: boolean;
}
