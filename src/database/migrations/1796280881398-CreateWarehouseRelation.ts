import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateWarehouseRelation1796280881398 implements MigrationInterface {
    name = 'CreateWarehouseRelation1796280881398'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "warehouses" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(150) NOT NULL, "address" character varying(200) NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_56ae21ee2432b2270b48867e4be" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."materials_unitofmeasure_enum" AS ENUM('kg', 'm2', 'm3')`);
        await queryRunner.query(`CREATE TABLE "materials" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying(150) NOT NULL, "slug" character varying(120) NOT NULL, "price" numeric(10,2) NOT NULL, "unitOfMeasure" "public"."materials_unitofmeasure_enum" NOT NULL, "weightPerUnitKg" numeric(8,2) NOT NULL, "isHeavyCargo" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "warehouse_id" uuid, CONSTRAINT "UQ_051578c40cd4979bb4446151ba7" UNIQUE ("slug"), CONSTRAINT "PK_2fd1a93ecb222a28bef28663fa0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "materials" ADD CONSTRAINT "FK_ce745ed6274ad11f5f9c6a6bdb6" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "materials" DROP CONSTRAINT "FK_ce745ed6274ad11f5f9c6a6bdb6"`);
        await queryRunner.query(`DROP TABLE "materials"`);
        await queryRunner.query(`DROP TYPE "public"."materials_unitofmeasure_enum"`);
        await queryRunner.query(`DROP TABLE "warehouses"`);
    }

}
