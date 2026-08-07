import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddDebugChannel1678143391391
  implements MigrationInterface
{
  name = 'OrganizationAddDebugChannel1678143391391';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "debugChannel" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "debugChannel"`,
    );
  }
}
