import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserRemoveInvitedDate1712687871420 implements MigrationInterface {
  name = 'UserRemoveInvitedDate1712687871420';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "invitedDate"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" ADD "invitedDate" TIMESTAMP`);
  }
}
