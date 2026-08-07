import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskBackfillOrganizationToken1700499494548
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`update "task" t
    set "organizationToken" = u."organizationToken"
    from "user" u
    where t."assignedToken"  = u."token" `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
