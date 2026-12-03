import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateWarehouseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  readonly name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  readonly address: string;

  @IsOptional()
  @IsBoolean()
  readonly isActive?: boolean;
}
