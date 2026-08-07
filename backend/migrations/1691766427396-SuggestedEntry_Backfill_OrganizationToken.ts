import { MigrationInterface, QueryRunner } from 'typeorm';

export class SuggestedEntryBackfillOrganizationToken1691766427396
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    queryRunner.query(`update "suggested_entry" se
            set "organizationToken" = u."organizationToken" 
            from "user" u
            where se."suggestorToken" = u."token"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // no-op.
  }
}
