import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationDeletedDate1694985880929
  implements MigrationInterface
{
  name = 'OrganizationDeletedDate1694985880929';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "deletedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "deletedDate"`,
    );
  }
}
