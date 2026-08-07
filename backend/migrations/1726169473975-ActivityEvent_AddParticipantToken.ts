import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActivityEventAddParticipantToken1726169473975
  implements MigrationInterface
{
  name = 'ActivityEventAddParticipantToken1726169473975';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "activity_event" ADD "participantToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "activity_event" DROP COLUMN "participantToken"`,
    );
  }
}
