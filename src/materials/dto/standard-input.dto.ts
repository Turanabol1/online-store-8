import { IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength, ValidateIf } from 'class-validator';

// Стандарт можна передати або існуючим id, або новими code/title (cascade insert)
export class StandardInputDto {
  @IsOptional()
  @IsUUID()
  readonly id?: string;

  @ValidateIf((value: StandardInputDto) => !value.id)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  readonly code?: string;

  @ValidateIf((value: StandardInputDto) => !value.id)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  readonly title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  readonly description?: string;
}
