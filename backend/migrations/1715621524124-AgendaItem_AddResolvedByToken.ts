import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgendaItemAddResolvedByToken1715621524124
  implements MigrationInterface
{
  name = 'AgendaItemAddResolvedByToken1715621524124';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ADD "resolvedByToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ADD CONSTRAINT "FK_d9b40b434500995f33f89f8551d" FOREIGN KEY ("resolvedByToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agenda_item" DROP CONSTRAINT "FK_d9b40b434500995f33f89f8551d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" DROP COLUMN "resolvedByToken"`,
    );
  }
}
