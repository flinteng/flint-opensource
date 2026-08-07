import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventRemoveObsoleteTokens1688400042294
  implements MigrationInterface
{
  name = 'EventRemoveObsoleteTokens1688400042294';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" DROP COLUMN "actionItemsToken"`,
    );
    await queryRunner.query(`ALTER TABLE "event" DROP COLUMN "documentToken"`);
    await queryRunner.query(`ALTER TABLE "event" DROP COLUMN "oneOnOneToken"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" ADD "oneOnOneToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "event" ADD "documentToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "event" ADD "actionItemsToken" character varying`,
    );
  }
}
