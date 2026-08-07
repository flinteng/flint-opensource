import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactAddIsPrivate1695741428904 implements MigrationInterface {
  name = 'ImpactAddIsPrivate1695741428904';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" ADD "isPrivate" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "impact" DROP COLUMN "isPrivate"`);
  }
}
