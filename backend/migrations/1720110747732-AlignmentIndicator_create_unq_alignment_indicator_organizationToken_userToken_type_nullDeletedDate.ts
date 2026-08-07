import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignmentIndicatorCreateUnqAlignmentIndicatorOrganizationTokenUserTokenTypeNullDeletedDate1720110747732
  implements MigrationInterface
{
  name =
    'AlignmentIndicatorCreateUnqAlignmentIndicatorOrganizationTokenUserTokenTypeNullDeletedDate1720110747732';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX "unq_alignment_indicator_organizationToken_userToken_type_nullDeletedDate" ON "alignment_indicator" ("organizationToken", "userToken", "type") WHERE "deletedDate" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."unq_alignment_indicator_organizationToken_userToken_type_nullDeletedDate"`,
    );
  }
}
