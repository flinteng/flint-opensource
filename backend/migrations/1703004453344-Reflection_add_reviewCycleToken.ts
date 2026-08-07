import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddReviewCycleToken1703004453344
  implements MigrationInterface
{
  name = 'ReflectionAddReviewCycleToken1703004453344';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "reviewCycleToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD CONSTRAINT "fk_reflection_reviewCycleToken" FOREIGN KEY ("reviewCycleToken") REFERENCES "review_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP CONSTRAINT "fk_reflection_reviewCycleToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP COLUMN "reviewCycleToken"`,
    );
  }
}
