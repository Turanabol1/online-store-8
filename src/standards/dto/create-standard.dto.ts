import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateStandardDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  readonly code: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  readonly title: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  readonly description?: string;
}
