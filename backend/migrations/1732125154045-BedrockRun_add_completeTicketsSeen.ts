import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockRunAddCompleteTicketsSeen1732125154045
  implements MigrationInterface
{
  name = 'BedrockRunAddCompleteTicketsSeen1732125154045';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" ADD "completeTicketsSeen" integer`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" DROP COLUMN "completeTicketsSeen"`,
    );
  }
}
