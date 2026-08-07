import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserNullablePassword1677536332601 implements MigrationInterface {
  name = 'UserNullablePassword1677536332601';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ALTER COLUMN "password" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ALTER COLUMN "password" SET NOT NULL`,
    );
  }
}
