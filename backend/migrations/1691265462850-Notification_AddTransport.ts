import { MigrationInterface, QueryRunner } from 'typeorm';

export class NotificationAddTransport1691265462850
  implements MigrationInterface
{
  name = 'NotificationAddTransport1691265462850';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "notification" ADD "transport" character varying NOT NULL DEFAULT 'SLACK'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "notification" DROP COLUMN "transport"`,
    );
  }
}
