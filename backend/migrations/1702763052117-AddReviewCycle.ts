import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddReviewCycle1702763052117 implements MigrationInterface {
  name = 'AddReviewCycle1702763052117';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "review_cycle" ("token" character varying NOT NULL, "name" character varying NOT NULL, "organizationToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_c8a3c54347dd0d1eaef21944020" PRIMARY KEY ("token"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "review_cycle"`);
  }
}
