import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventAddReflectionToken1707163260854
  implements MigrationInterface
{
  name = 'EventAddReflectionToken1707163260854';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" ADD "reflectionToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "event" DROP COLUMN "reflectionToken"`,
    );
  }
}
