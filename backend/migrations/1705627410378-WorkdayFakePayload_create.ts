import { MigrationInterface, QueryRunner } from 'typeorm';

export class WorkdayFakePayloadCreate1705627410378
  implements MigrationInterface
{
  name = 'WorkdayFakePayloadCreate1705627410378';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "workday_fake_payload" ("token" character varying NOT NULL, "name" character varying NOT NULL, "raw" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_f3f191dc7b6d4a80d4631be0957" UNIQUE ("name"), CONSTRAINT "PK_a38bd0e86e733ad65fedc9901f4" PRIMARY KEY ("token"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "workday_fake_payload"`);
  }
}
