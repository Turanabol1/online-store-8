import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SlugService } from '../shared/slug/slug.service.js';
import { StandardEntity } from '../standards/entities/standard.entity.js';
import type { WarehouseEntity } from '../warehouses/entities/warehouse.entity.js';
import type { CreateMaterialDto } from './dto/create-material.dto.js';
import type { StandardInputDto } from './dto/standard-input.dto.js';
import type { UpdateMaterialDto } from './dto/update-material.dto.js';
import { BuildingMaterialEntity } from './entities/building-material.entity.js';

@Injectable()
export class MaterialsService {
  constructor(
    @InjectRepository(BuildingMaterialEntity)
    private readonly repository: Repository<BuildingMaterialEntity>,
    @InjectRepository(StandardEntity)
    private readonly standardRepository: Repository<StandardEntity>,
    private readonly slugService: SlugService,
  ) {}

  // Фільтр за зв'язаною M:N сутністю через QueryBuilder
  async findAll(standard?: string): Promise<BuildingMaterialEntity[]> {
    if (standard) {
      return this.repository
        .createQueryBuilder('material')
        .leftJoinAndSelect('material.warehouse', 'warehouse')
        .innerJoinAndSelect('material.standards', 'standard')
        .where('standard.code ILIKE :search OR standard.title ILIKE :search', {
          search: `%${standard}%`,
        })
        .orderBy('material.createdAt', 'DESC')
        .getMany();
    }

    return this.repository.find({
      relations: { warehouse: true, standards: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<BuildingMaterialEntity> {
    // relations завантажує склад і стандарти разом із матеріалом
    const item = await this.repository.findOne({
      where: { id },
      relations: { warehouse: true, standards: true },
    });
    if (!item) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    return item;
  }

  async create(dto: CreateMaterialDto): Promise<BuildingMaterialEntity> {
    // create() лише будує об'єкт у пам'яті, а save() виконує INSERT
    const item = this.repository.create({
      title: dto.title,
      price: dto.price,
      unitOfMeasure: dto.unitOfMeasure,
      weightPerUnitKg: dto.weightPerUnitKg,
      isHeavyCargo: dto.isHeavyCargo,
      slug: this.slugService.generateSlug(dto.title),
      warehouse: dto.warehouseId
        ? ({ id: dto.warehouseId } as WarehouseEntity)
        : null,
      standards: await this.resolveStandards(dto.standards),
    });
    return this.repository.save(item);
  }

  async update(id: string, dto: UpdateMaterialDto): Promise<BuildingMaterialEntity> {
    const item = await this.findOne(id);
    const { warehouseId, standards, ...fields } = dto;
    this.repository.merge(item, fields);

    // slug залежить від title, тому перегенеровуємо його лише коли назва змінилася
    if (dto.title !== undefined) {
      item.slug = this.slugService.generateSlug(dto.title);
    }

    if (warehouseId !== undefined) {
      item.warehouse = warehouseId
        ? ({ id: warehouseId } as WarehouseEntity)
        : null;
    }

    const resolvedStandards = await this.resolveStandards(standards);
    if (resolvedStandards !== undefined) {
      item.standards = resolvedStandards;
    }

    return this.repository.save(item);
  }

  async remove(id: string): Promise<void> {
    // Спершу перевіряємо існування, щоб повернути 404 для невідомого ID
    await this.findOne(id);
    await this.repository.delete(id);
  }

  // Існуючі стандарти підтягуються за id, нові створюються каскадно
  private async resolveStandards(
    input?: StandardInputDto[],
  ): Promise<StandardEntity[] | undefined> {
    if (!input) {
      return undefined;
    }

    const result: StandardEntity[] = [];
    for (const item of input) {
      if (item.id) {
        const existing = await this.standardRepository.findOneBy({ id: item.id });
        if (!existing) {
          throw new NotFoundException(`Стандарт з ID ${item.id} не знайдено`);
        }
        result.push(existing);
      } else {
        result.push(
          this.standardRepository.create({
            code: item.code!,
            title: item.title!,
            description: item.description ?? null,
          }),
        );
      }
    }
    return result;
  }
}
