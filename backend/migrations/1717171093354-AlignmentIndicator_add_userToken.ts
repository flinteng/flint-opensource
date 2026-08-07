import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignmentIndicatorAddUserToken1717171093354
  implements MigrationInterface
{
  name = 'AlignmentIndicatorAddUserToken1717171093354';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" ADD "userToken" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" ADD CONSTRAINT "unq_alignment_indicator_organizationToken_userToken" UNIQUE ("organizationToken", "userToken")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" DROP CONSTRAINT "unq_alignment_indicator_organizationToken_userToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" DROP COLUMN "userToken"`,
    );
  }
}
