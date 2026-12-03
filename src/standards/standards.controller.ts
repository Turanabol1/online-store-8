import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CreateStandardDto } from './dto/create-standard.dto.js';
import { StandardsService } from './standards.service.js';

@Controller('standards')
export class StandardsController {
  constructor(private readonly standardsService: StandardsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateStandardDto) {
    return this.standardsService.create(dto);
  }

  @Get()
  findAll() {
    return this.standardsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.standardsService.findOne(id);
  }
}
