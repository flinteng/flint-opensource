import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddActivationDate1682180447631
  implements MigrationInterface
{
  name = 'OrganizationAddActivationDate1682180447631';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "activationDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "activationDate"`,
    );
  }
}
