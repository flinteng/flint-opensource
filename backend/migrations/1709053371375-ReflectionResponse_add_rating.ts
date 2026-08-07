import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionResponseAddRating1709053371375
  implements MigrationInterface
{
  name = 'ReflectionResponseAddRating1709053371375';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_response" ADD "rating" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_response" ALTER COLUMN "content" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_response" ALTER COLUMN "content" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection_response" DROP COLUMN "rating"`,
    );
  }
}
