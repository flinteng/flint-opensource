import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactBackfillOrganizationToken1691686968421
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    queryRunner.query(`update "impact" i
        set "organizationToken" = u."organizationToken" 
        from "user" u
        where i."userToken" = u."token"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // no-op.
  }
}
