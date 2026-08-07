import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackRequestAddOrganizationToken1691690469641
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" ADD "organizationToken" character varying DEFAULT NULL CONSTRAINT fk_feedback_request_organizationToken REFERENCES organization (token) ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback_request" DROP COLUMN "organizationToken"`,
    );
  }
}
