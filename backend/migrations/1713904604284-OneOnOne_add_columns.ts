import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneAddColumns1713904604284 implements MigrationInterface {
  name = 'OneOnOneAddColumns1713904604284';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "privateNote"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "ownerUserToken" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "counterpartUserToken" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "ownerPrivateNote" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "counterpartPrivateNote" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "createdDate" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "updatedDate" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "deletedDate" TIMESTAMP`,
    );

    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD CONSTRAINT "FK_03bc73bdb94b522fe0029cec013" FOREIGN KEY ("ownerUserToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD CONSTRAINT "FK_5d82b95be40f703c692402972e6" FOREIGN KEY ("counterpartUserToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP CONSTRAINT "FK_5d82b95be40f703c692402972e6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP CONSTRAINT "FK_03bc73bdb94b522fe0029cec013"`,
    );

    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "deletedDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "updatedDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "createdDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "counterpartPrivateNote"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "ownerPrivateNote"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "counterpartUserToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "ownerUserToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "privateNote" character varying NOT NULL`,
    );
  }
}
