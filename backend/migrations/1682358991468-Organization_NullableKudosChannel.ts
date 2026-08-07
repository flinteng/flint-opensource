import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationNullableKudosChannel1682358991468
  implements MigrationInterface
{
  name = 'OrganizationNullableKudosChannel1682358991468';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ALTER COLUMN "kudosChannel" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ALTER COLUMN "kudosChannel" SET NOT NULL`,
    );
  }
}
