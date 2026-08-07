import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGoal1712071136944 implements MigrationInterface {
  name = 'AddGoal1712071136944';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "goal" ("token" character varying NOT NULL, "title" character varying NOT NULL, "content" character varying, "userToken" character varying NOT NULL, "authorToken" character varying NOT NULL, "organizationToken" character varying NOT NULL, "state" character varying NOT NULL DEFAULT 'OPEN', "dueDate" TIMESTAMP, "feedbackToken" character varying, "reflectionToken" character varying, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_2ec80a53bc831e0fc41eb9a0851" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal" ADD CONSTRAINT "FK_82f58d66d3651a39a883dc46e05" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal" ADD CONSTRAINT "FK_da37926d4208df952c7831129c6" FOREIGN KEY ("authorToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal" ADD CONSTRAINT "FK_4103265614286c5ad96a79600bd" FOREIGN KEY ("feedbackToken") REFERENCES "feedback"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal" ADD CONSTRAINT "FK_2daf6369cc8bd0dedd586828dbd" FOREIGN KEY ("reflectionToken") REFERENCES "reflection"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "goal" DROP CONSTRAINT "FK_2daf6369cc8bd0dedd586828dbd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal" DROP CONSTRAINT "FK_4103265614286c5ad96a79600bd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal" DROP CONSTRAINT "FK_da37926d4208df952c7831129c6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "goal" DROP CONSTRAINT "FK_82f58d66d3651a39a883dc46e05"`,
    );
    await queryRunner.query(`DROP TABLE "goal"`);
  }
}
