import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFeatureOverride1689955236046 implements MigrationInterface {
  name = 'AddFeatureOverride1689955236046';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "feature_override" ("token" character varying NOT NULL, "feature" character varying NOT NULL, "entityToken" character varying NOT NULL, "numberValue" integer, "stringValue" character varying, "booleanValue" boolean, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_47eddd09454f098ef335a1dab34" PRIMARY KEY ("token"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "feature_override"`);
  }
}
