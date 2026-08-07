import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRequestBackfillOrganizationToken1695675480896
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`update "feedback_request" fr
    set "organizationToken" = u."organizationToken"
    from "user" u
    where fr."giverToken"  = u."token" `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reverted.
  }
}
