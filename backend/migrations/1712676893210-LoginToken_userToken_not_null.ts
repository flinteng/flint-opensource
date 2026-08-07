import { MigrationInterface, QueryRunner } from 'typeorm';

export class LoginTokenUserTokenNotNull1712676893210
  implements MigrationInterface
{
  name = 'LoginTokenUserTokenNotNull1712676893210';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "login_token" ALTER COLUMN "userToken" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "login_token" ALTER COLUMN "userToken" DROP NOT NULL`,
    );
  }
}
