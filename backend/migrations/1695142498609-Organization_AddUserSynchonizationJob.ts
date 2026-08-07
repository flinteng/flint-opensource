import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddUserSynchonizationJob1695142498609
  implements MigrationInterface
{
  name = 'OrganizationAddUserSynchonizationJob1695142498609';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "userSynchronizationJob" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "userSynchronizationJob"`,
    );
  }
}
