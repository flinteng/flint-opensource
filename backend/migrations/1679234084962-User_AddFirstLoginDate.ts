import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddFirstLoginDate1679234084962 implements MigrationInterface {
  name = 'UserAddFirstLoginDate1679234084962';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "firstLoginDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "firstLoginDate"`);
  }
}
