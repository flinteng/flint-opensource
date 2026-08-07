import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskTypeRatingToPeerSurvey1683572923368
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "task" SET "type" = 'PEER_SURVEY' WHERE "type" = 'RATING'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "task" SET "type" = 'RATING' WHERE "type" = 'PEER_SURVEY'`,
    );
  }
}
