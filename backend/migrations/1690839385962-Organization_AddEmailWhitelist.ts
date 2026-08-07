import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddEmailWhitelist1690839385962
  implements MigrationInterface
{
  name = 'OrganizationAddEmailWhitelist1690839385962';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "emailWhitelist" character varying array`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "emailWhitelist"`,
    );
  }
}
