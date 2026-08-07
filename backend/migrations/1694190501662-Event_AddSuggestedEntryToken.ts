import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventAddSuggestedEntryToken1694190501662
  implements MigrationInterface
{
  name = 'EventAddSuggestedEntryToken1694190501662';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" ADD "suggestedEntryToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" DROP COLUMN "suggestedEntryToken"`,
    );
  }
}
