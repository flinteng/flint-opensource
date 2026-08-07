import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackAddHealthCheckToken1684676642494
  implements MigrationInterface
{
  name = 'FeedbackAddHealthCheckToken1684676642494';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD "healthCheckToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP COLUMN "healthCheckToken"`,
    );
  }
}
