import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionBackfillQuestionSetToken1702914521944
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "reflection" SET "questionSetToken" = 'rqs_manager' WHERE "questionSetToken" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
