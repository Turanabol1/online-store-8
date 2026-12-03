import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { CreateWarehouseDto } from './dto/create-warehouse.dto.js';
import { WarehouseEntity } from './entities/warehouse.entity.js';

@Injectable()
export class WarehousesService {
  constructor(
    @InjectRepository(WarehouseEntity)
    private readonly repository: Repository<WarehouseEntity>,
  ) {}

  async create(dto: CreateWarehouseDto): Promise<WarehouseEntity> {
    const warehouse = this.repository.create({
      name: dto.name,
      address: dto.address,
      isActive: dto.isActive ?? true,
    });
    return this.repository.save(warehouse);
  }

  async findAll(): Promise<WarehouseEntity[]> {
    return this.repository.find({
      relations: { materials: true },
      order: { createdAt: 'ASC' },
    });
  }

  async findOne(id: string): Promise<WarehouseEntity> {
    const warehouse = await this.repository.findOne({
      where: { id },
      relations: { materials: true },
    });
    if (!warehouse) {
      throw new NotFoundException(`Склад з ID ${id} не знайдено`);
    }
    return warehouse;
  }
}
