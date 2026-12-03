import { MigrationInterface, QueryRunner } from "typeorm";

export class AddStandardsRelation1796280980873 implements MigrationInterface {
    name = 'AddStandardsRelation1796280980873'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "standards" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying(50) NOT NULL, "title" character varying(150) NOT NULL, "description" character varying(255), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_f6fcd359dfad9fb4da88b1cb428" UNIQUE ("code"), CONSTRAINT "PK_cb084ce5e29cc74efe0befbefa8" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "material_standards" ("material_id" uuid NOT NULL, "standard_id" uuid NOT NULL, CONSTRAINT "PK_e07286d03c3fd25ce31e4d0620f" PRIMARY KEY ("material_id", "standard_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_0088bf3e183c352025bfb40b7d" ON "material_standards"  ("material_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_87850cca26e8ca1f73f4e4aa58" ON "material_standards"  ("standard_id") `);
        await queryRunner.query(`ALTER TABLE "material_standards" ADD CONSTRAINT "FK_0088bf3e183c352025bfb40b7d3" FOREIGN KEY ("material_id") REFERENCES "materials"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "material_standards" ADD CONSTRAINT "FK_87850cca26e8ca1f73f4e4aa587" FOREIGN KEY ("standard_id") REFERENCES "standards"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "material_standards" DROP CONSTRAINT "FK_87850cca26e8ca1f73f4e4aa587"`);
        await queryRunner.query(`ALTER TABLE "material_standards" DROP CONSTRAINT "FK_0088bf3e183c352025bfb40b7d3"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_87850cca26e8ca1f73f4e4aa58"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0088bf3e183c352025bfb40b7d"`);
        await queryRunner.query(`DROP TABLE "material_standards"`);
        await queryRunner.query(`DROP TABLE "standards"`);
    }

}
