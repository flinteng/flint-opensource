import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddDisableNoticiations1722966598024
  implements MigrationInterface
{
  name = 'UserAddDisableNoticiations1722966598024';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "disableNotifications" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "disableNotifications"`,
    );
  }
}
