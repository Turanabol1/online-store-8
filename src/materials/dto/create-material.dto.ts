import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { UnitOfMeasures } from '../entities/building-material.entity.js';
import type { UnitOfMeasure } from '../entities/building-material.entity.js';
import { StandardInputDto } from './standard-input.dto.js';

export class CreateMaterialDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  readonly title: string;

  @IsNumber()
  @IsPositive()
  readonly price: number;

  @IsEnum(UnitOfMeasures)
  readonly unitOfMeasure: UnitOfMeasure;

  @IsNumber()
  @IsPositive()
  readonly weightPerUnitKg: number;

  @IsBoolean()
  readonly isHeavyCargo: boolean;

  // Ідентифікатор складу, до якого належить матеріал
  @IsOptional()
  @IsUUID()
  readonly warehouseId?: string;

  // Існуючі стандарти (за id) або нові (code/title) — зберігаються каскадно
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StandardInputDto)
  readonly standards?: StandardInputDto[];
}
