import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionBackfillState1703192266019
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `update reflection r set "state" = 'SHARED' where state = 'COMPLETE';`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `update reflection r set "state" = 'COMPLETE' where state = 'SHARED';`,
    );
  }
}
