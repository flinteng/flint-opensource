import { MigrationInterface, QueryRunner } from 'typeorm';

export class HealthCheckAdd1684606978969 implements MigrationInterface {
  name = 'HealthCheckAdd1684606978969';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "health_check" ("token" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "startedDate" TIMESTAMP, "endedDate" TIMESTAMP, "organizationToken" character varying NOT NULL, "projectToken" character varying, CONSTRAINT "PK_241415a92a7de096d9f48887885" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" ADD "healthCheckToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD "healthCheckToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" ADD CONSTRAINT "FK_c30c8fe57cc8d085ae6d99a1c09" FOREIGN KEY ("healthCheckToken") REFERENCES "health_check"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "health_check" ADD CONSTRAINT "FK_d77fe26b8c2d566fffe0537318d" FOREIGN KEY ("projectToken") REFERENCES "project"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "FK_42c04a0e35bb9a8bf4485b24cf8" FOREIGN KEY ("healthCheckToken") REFERENCES "health_check"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "FK_42c04a0e35bb9a8bf4485b24cf8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "health_check" DROP CONSTRAINT "FK_d77fe26b8c2d566fffe0537318d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" DROP CONSTRAINT "FK_c30c8fe57cc8d085ae6d99a1c09"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" DROP COLUMN "healthCheckToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" DROP COLUMN "healthCheckToken"`,
    );
    await queryRunner.query(`DROP TABLE "health_check"`);
  }
}
