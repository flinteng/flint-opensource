import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActivityEventAddUserToken1719340173359
  implements MigrationInterface
{
  name = 'ActivityEventAddUserToken1719340173359';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "activity_event" ADD "userToken" character varying NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "activity_event" DROP COLUMN "userToken"`,
    );
  }
}
