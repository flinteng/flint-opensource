import { MigrationInterface, QueryRunner } from 'typeorm';

export class NotifcationAddResentBy1702413041328 implements MigrationInterface {
  name = 'NotifcationAddResentBy1702413041328';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "notification" ADD "resentBy" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "notification" DROP COLUMN "resentBy"`,
    );
  }
}
