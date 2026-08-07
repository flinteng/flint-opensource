import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActivityEventAddAgendaActionItemTokens1725566626358
  implements MigrationInterface
{
  name = 'ActivityEventAddAgendaActionItemTokens1725566626358';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "activity_event" ADD "agendaItemToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "activity_event" ADD "actionItemToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "activity_event" DROP COLUMN "actionItemToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "activity_event" DROP COLUMN "agendaItemToken"`,
    );
  }
}
