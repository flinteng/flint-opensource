import { MigrationInterface, QueryRunner } from 'typeorm';

export class NotificationTemplate1694029029249 implements MigrationInterface {
  name = 'NotificationTemplate1694029029249';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "notification_template" ("token" character varying NOT NULL, "type" character varying NOT NULL, "blocks" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_3167a0403d6fac2b4f5a61c2f45" UNIQUE ("type"), CONSTRAINT "PK_e21dac3febe97a2a264e84c6de8" PRIMARY KEY ("token"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "notification_template"`);
  }
}
