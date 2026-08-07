import { MigrationInterface, QueryRunner } from 'typeorm';

export class CampaignQuestionTokenNullable1678305311019
  implements MigrationInterface
{
  name = 'CampaignQuestionTokenNullable1678305311019';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "campaign" ALTER COLUMN "questionToken" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "campaign" ALTER COLUMN "questionToken" SET NOT NULL`,
    );
  }
}
