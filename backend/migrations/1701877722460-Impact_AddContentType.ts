import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactAddContentType1701877722460 implements MigrationInterface {
  name = 'ImpactAddContentType1701877722460';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" ADD "contentType" character varying NOT NULL DEFAULT 'text/html'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "impact" DROP COLUMN "contentType"`);
  }
}
