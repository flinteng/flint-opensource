import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddSlackUser1699288913094 implements MigrationInterface {
  name = 'UserAddSlackUser1699288913094';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" ADD "slackUser" jsonb`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "slackUser"`);
  }
}
