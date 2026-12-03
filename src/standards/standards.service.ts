import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { CreateStandardDto } from './dto/create-standard.dto.js';
import { StandardEntity } from './entities/standard.entity.js';

@Injectable()
export class StandardsService {
  constructor(
    @InjectRepository(StandardEntity)
    private readonly repository: Repository<StandardEntity>,
  ) {}

  async create(dto: CreateStandardDto): Promise<StandardEntity> {
    const standard = this.repository.create({
      code: dto.code,
      title: dto.title,
      description: dto.description ?? null,
    });
    return this.repository.save(standard);
  }

  async findAll(): Promise<StandardEntity[]> {
    return this.repository.find({ order: { code: 'ASC' } });
  }

  async findOne(id: string): Promise<StandardEntity> {
    const standard = await this.repository.findOne({
      where: { id },
      relations: { materials: true },
    });
    if (!standard) {
      throw new NotFoundException(`Стандарт з ID ${id} не знайдено`);
    }
    return standard;
  }
}
