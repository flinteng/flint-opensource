import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignmentIndicatorRemoveUnqAlignmentIndicatorOrganizationTokenUserTokenType1720109960277
  implements MigrationInterface
{
  name =
    'AlignmentIndicatorRemoveUnqAlignmentIndicatorOrganizationTokenUserTokenType1720109960277';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" DROP CONSTRAINT "unq_alignment_indicator_organizationToken_userToken_type"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" ADD CONSTRAINT "unq_alignment_indicator_organizationToken_userToken_type" UNIQUE ("organizationToken", "type", "userToken")`,
    );
  }
}
