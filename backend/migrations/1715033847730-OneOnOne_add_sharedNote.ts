import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneAddSharedNote1715033847730 implements MigrationInterface {
  name = 'OneOnOneAddSharedNote1715033847730';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "ownerSharedNote" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "counterpartSharedNote" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "counterpartSharedNote"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "ownerSharedNote"`,
    );
  }
}
