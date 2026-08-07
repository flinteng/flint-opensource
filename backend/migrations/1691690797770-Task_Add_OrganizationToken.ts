import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskAddOrganizationToken1691690797770
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" ADD "organizationToken" character varying DEFAULT NULL CONSTRAINT fk_task_organizationToken REFERENCES organization (token) ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" DROP COLUMN "organizationToken"`,
    );
  }
}
