import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddQuestionSetToken1702665681265
  implements MigrationInterface
{
  name = 'ReflectionAddQuestionSetToken1702665681265';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "questionSetToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP COLUMN "questionSetToken"`,
    );
  }
}
