import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserBackfillManagerTokens1720556806465
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    queryRunner.query(
      `update "user" set "managerTokens" = ARRAY["managerToken"] where "managerToken" is not null`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {}
}
