import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactAddSuggestedEntryToken1690921041951
  implements MigrationInterface
{
  name = 'ImpactAddSuggestedEntryToken1690921041951';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" ADD "suggestedEntryToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" DROP COLUMN "suggestedEntryToken"`,
    );
  }
}
