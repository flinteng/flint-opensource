import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignmentIndicatorUpdateUnqAlignmentIndicator1717432551720
  implements MigrationInterface
{
  name = 'AlignmentIndicatorUpdateUnqAlignmentIndicator1717432551720';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" DROP CONSTRAINT "unq_alignment_indicator_organizationToken_userToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" ADD CONSTRAINT "unq_alignment_indicator_organizationToken_userToken_type" UNIQUE ("organizationToken", "userToken", "type")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" DROP CONSTRAINT "unq_alignment_indicator_organizationToken_userToken_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" ADD CONSTRAINT "unq_alignment_indicator_organizationToken_userToken" UNIQUE ("organizationToken", "userToken")`,
    );
  }
}
