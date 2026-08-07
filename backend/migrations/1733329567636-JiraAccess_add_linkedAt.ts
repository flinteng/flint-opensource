import { MigrationInterface, QueryRunner } from 'typeorm';

export class JiraAccessAddLinkedAt1733329567636 implements MigrationInterface {
  name = 'JiraAccessAddLinkedAt1733329567636';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "jira_access" ADD "linkedAt" TIMESTAMP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "jira_access" DROP COLUMN "linkedAt"`);
  }
}
