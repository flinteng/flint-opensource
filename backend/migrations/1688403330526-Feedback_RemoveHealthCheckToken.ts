import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRemoveHealthCheckToken1688403330526
  implements MigrationInterface
{
  name = 'FeedbackRemoveHealthCheckToken1688403330526';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP COLUMN "healthCheckToken"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD "healthCheckToken" character varying`,
    );
  }
}
