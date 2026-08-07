import { MigrationInterface, QueryRunner } from 'typeorm';

export class NotifcationAddResentFrom1702411343472
  implements MigrationInterface
{
  name = 'NotifcationAddResentFrom1702411343472';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "notification" ADD "resentFrom" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "notification" DROP COLUMN "resentFrom"`,
    );
  }
}
