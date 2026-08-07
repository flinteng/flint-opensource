import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddState1698245754672 implements MigrationInterface {
  name = 'ReflectionAddState1698245754672';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "state" character varying NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "reflection" DROP COLUMN "state"`);
  }
}
