import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationRemoveKudosChannel1688395321414
  implements MigrationInterface
{
  name = 'OrganizationRemoveKudosChannel1688395321414';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "kudosChannel"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "kudosChannel" character varying`,
    );
  }
}
