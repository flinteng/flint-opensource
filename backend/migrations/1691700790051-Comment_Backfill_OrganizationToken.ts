import { MigrationInterface, QueryRunner } from 'typeorm';

export class CommentBackfillOrganizationToken1691700790051
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    queryRunner.query(`update "comment" c
    set "organizationToken" = u."organizationToken"
    from "user" u
    where c."authorToken"  = u."token" `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // no-op.
  }
}
