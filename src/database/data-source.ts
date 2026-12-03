import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { BuildingMaterialEntity } from '../materials/entities/building-material.entity.js';
import { StandardEntity } from '../standards/entities/standard.entity.js';
import { WarehouseEntity } from '../warehouses/entities/warehouse.entity.js';

// Єдине джерело конфігурації для TypeORM CLI (міграції).
// Використовується скомпільована версія: dist/database/data-source.js
export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'nest_user',
  password: process.env.DB_PASSWORD ?? 'nest_password',
  database: process.env.DB_NAME ?? 'store_db',
  entities: [BuildingMaterialEntity, WarehouseEntity, StandardEntity],
  migrations: ['dist/database/migrations/*.js'],
  synchronize: false,
  logging: ['schema', 'error', 'warn'],
});
