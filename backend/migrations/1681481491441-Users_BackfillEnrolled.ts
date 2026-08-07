import { MigrationInterface, QueryRunner } from 'typeorm';

export class UsersBackfillEnrolled1681481491441 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "user" SET "role" = 'ENROLLED' WHERE "role" = 'EMPLOYEE'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "user" SET "role" = 'EMPLOYEE' WHERE "role" = 'ENROLLED'`,
    );
  }
}
