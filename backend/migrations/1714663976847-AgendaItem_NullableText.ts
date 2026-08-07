import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgendaItemNullableText1714663976847 implements MigrationInterface {
  name = 'AgendaItemNullableText1714663976847';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ALTER COLUMN "text" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ALTER COLUMN "text" SET NOT NULL`,
    );
  }
}
