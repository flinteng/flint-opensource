import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactAddIsPublic1723564963606 implements MigrationInterface {
  name = 'ImpactAddIsPublic1723564963606';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" ADD "isPublic" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "impact" DROP COLUMN "isPublic"`);
  }
}
