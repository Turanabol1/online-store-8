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

// Ті самі правила, що й у CreateMaterialDto, але кожне поле необов'язкове
export class UpdateMaterialDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  readonly title?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  readonly price?: number;

  @IsOptional()
  @IsEnum(UnitOfMeasures)
  readonly unitOfMeasure?: UnitOfMeasure;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  readonly weightPerUnitKg?: number;

  @IsOptional()
  @IsBoolean()
  readonly isHeavyCargo?: boolean;

  @IsOptional()
  @IsUUID()
  readonly warehouseId?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StandardInputDto)
  readonly standards?: StandardInputDto[];
}
