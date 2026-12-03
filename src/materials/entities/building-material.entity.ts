import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { decimalTransformer } from '../../common/decimal.transformer.js';
import { StandardEntity } from '../../standards/entities/standard.entity.js';
import { WarehouseEntity } from '../../warehouses/entities/warehouse.entity.js';

// Варіант 6: будівельні матеріали
// Об'єкт замість масиву: так class-validator сам виводить у повідомленні список допустимих значень
export const UnitOfMeasures = { Kg: 'kg', M2: 'm2', M3: 'm3' } as const;
export type UnitOfMeasure = (typeof UnitOfMeasures)[keyof typeof UnitOfMeasures];

@Entity('materials')
export class BuildingMaterialEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150 })
  title: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  slug: string;

  // decimal(10,2) — грошове значення з двома знаками після коми
  @Column({ type: 'decimal', precision: 10, scale: 2, transformer: decimalTransformer })
  price: number;

  @Column({ type: 'enum', enum: Object.values(UnitOfMeasures) })
  unitOfMeasure: UnitOfMeasure;

  @Column({ type: 'decimal', precision: 8, scale: 2, transformer: decimalTransformer })
  weightPerUnitKg: number;

  @Column({ type: 'boolean', default: false })
  isHeavyCargo: boolean;

  // Багато матеріалів можуть зберігатися на одному складі
  @ManyToOne(() => WarehouseEntity, (warehouse) => warehouse.materials, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'warehouse_id' })
  warehouse: WarehouseEntity | null;

  // Один матеріал може відповідати багатьом стандартам якості (ДСТУ)
  @ManyToMany(() => StandardEntity, (standard) => standard.materials, {
    cascade: true,
  })
  @JoinTable({
    name: 'material_standards',
    joinColumn: { name: 'material_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'standard_id', referencedColumnName: 'id' },
  })
  standards: StandardEntity[];

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;
}
