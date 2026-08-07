import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventAddImpactCommentTokens1694188278564
  implements MigrationInterface
{
  name = 'EventAddImpactCommentTokens1694188278564';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" ADD "commentToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "event" ADD "impactToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "event" DROP COLUMN "impactToken"`);
    await queryRunner.query(`ALTER TABLE "event" DROP COLUMN "commentToken"`);
  }
}
