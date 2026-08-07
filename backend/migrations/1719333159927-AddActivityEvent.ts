import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddActivityEvent1719333159927 implements MigrationInterface {
  name = 'AddActivityEvent1719333159927';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "activity_event" ("token" character varying NOT NULL, "type" character varying NOT NULL, "organizationToken" character varying NOT NULL, "goalToken" character varying, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_f2eb6c9abc9a3308fc6fbb53a8b" PRIMARY KEY ("token"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "activity_event"`);
  }
}
