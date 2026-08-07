import { MigrationInterface, QueryRunner } from 'typeorm';

export class UsersAddSlackImageUrl1681485843867 implements MigrationInterface {
  name = 'UsersAddSlackImageUrl1681485843867';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "slackImageUrl" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "slackImageUrl"`);
  }
}
