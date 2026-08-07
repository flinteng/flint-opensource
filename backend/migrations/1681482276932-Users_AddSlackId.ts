import { MigrationInterface, QueryRunner } from 'typeorm';

export class UsersAddSlackId1681482276932 implements MigrationInterface {
  name = 'UsersAddSlackId1681482276932';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "slackId" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "slackId"`);
  }
}
