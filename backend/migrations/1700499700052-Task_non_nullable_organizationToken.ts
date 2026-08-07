import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskNonNullableOrganizationToken1700499700052
  implements MigrationInterface
{
  name = 'TaskNonNullableOrganizationToken1700499700052';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "fk_task_organizationtoken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ALTER COLUMN "organizationToken" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "fk_task_organizationtoken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "fk_task_organizationtoken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ALTER COLUMN "organizationToken" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "fk_task_organizationtoken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }
}
