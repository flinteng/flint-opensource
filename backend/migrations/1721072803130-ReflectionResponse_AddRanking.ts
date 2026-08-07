import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionResponseAddRanking1721072803130
  implements MigrationInterface
{
  name = 'ReflectionResponseAddRanking1721072803130';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_response" ADD "ranking" jsonb`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection_response" DROP COLUMN "ranking"`,
    );
  }
}
