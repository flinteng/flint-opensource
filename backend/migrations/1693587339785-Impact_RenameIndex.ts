import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactRenameIndex1693587339785 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" RENAME CONSTRAINT "fk_organizationToken" TO fk_impact_organizationToken`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" RENAME CONSTRAINT "fk_impact_organizationToken" TO fk_organizationToken`,
    );
  }
}
