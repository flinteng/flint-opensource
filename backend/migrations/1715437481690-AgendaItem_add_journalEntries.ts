import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgendaItemAddJournalEntries1715437481690
  implements MigrationInterface
{
  name = 'AgendaItemAddJournalEntries1715437481690';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "agenda_item_journal_entries_impact" ("agendaItemToken" character varying NOT NULL, "impactToken" character varying NOT NULL, CONSTRAINT "PK_5964dc26adde107853c986488df" PRIMARY KEY ("agendaItemToken", "impactToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3c6ffcdc9dd08042ef92b4bca6" ON "agenda_item_journal_entries_impact" ("agendaItemToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_92ab8c0b4cb3861bee7ce1a5b3" ON "agenda_item_journal_entries_impact" ("impactToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item_journal_entries_impact" ADD CONSTRAINT "FK_3c6ffcdc9dd08042ef92b4bca63" FOREIGN KEY ("agendaItemToken") REFERENCES "agenda_item"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item_journal_entries_impact" ADD CONSTRAINT "FK_92ab8c0b4cb3861bee7ce1a5b39" FOREIGN KEY ("impactToken") REFERENCES "impact"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agenda_item_journal_entries_impact" DROP CONSTRAINT "FK_92ab8c0b4cb3861bee7ce1a5b39"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item_journal_entries_impact" DROP CONSTRAINT "FK_3c6ffcdc9dd08042ef92b4bca63"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_92ab8c0b4cb3861bee7ce1a5b3"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3c6ffcdc9dd08042ef92b4bca6"`,
    );
    await queryRunner.query(`DROP TABLE "agenda_item_journal_entries_impact"`);
  }
}
