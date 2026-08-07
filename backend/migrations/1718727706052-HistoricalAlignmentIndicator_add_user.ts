import { MigrationInterface, QueryRunner } from 'typeorm';

export class HistoricalAlignmentIndicatorAddUser1718727706052
  implements MigrationInterface
{
  name = 'HistoricalAlignmentIndicatorAddUser1718727706052';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "historical_alignment_indicator" ADD CONSTRAINT "fk_historical_alignment_indicator_userToken" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "historical_alignment_indicator" DROP CONSTRAINT "fk_historical_alignment_indicator_userToken"`,
    );
  }
}
