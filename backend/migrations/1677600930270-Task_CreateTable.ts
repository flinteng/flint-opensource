import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskCreateTable1677600930270 implements MigrationInterface {
  name = 'TaskCreateTable1677600930270';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "task" ("token" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "dueDate" TIMESTAMP, "completedDate" TIMESTAMP, "assignedToken" character varying NOT NULL, "title" character varying NOT NULL, CONSTRAINT "PK_eb09ac48d053ea674b8b86043de" PRIMARY KEY ("token"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "task"`);
  }
}
