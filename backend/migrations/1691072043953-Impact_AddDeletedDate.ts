import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactAddDeletedDate1691072043953 implements MigrationInterface {
  name = 'ImpactAddDeletedDate1691072043953';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "impact" ADD "deletedDate" TIMESTAMP`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "impact" DROP COLUMN "deletedDate"`);
  }
}
