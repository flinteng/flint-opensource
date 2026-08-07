import { MigrationInterface, QueryRunner } from 'typeorm';

export class SuggestedEntryAddChatCompletion1701121147688
  implements MigrationInterface
{
  name = 'SuggestedEntryAddChatCompletion1701121147688';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ADD "chatCompletionToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ADD CONSTRAINT "UQ_16835453b560c89b1d0246efec7" UNIQUE ("chatCompletionToken")`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ADD CONSTRAINT "FK_16835453b560c89b1d0246efec7" FOREIGN KEY ("chatCompletionToken") REFERENCES "chat_completion"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" DROP CONSTRAINT "FK_16835453b560c89b1d0246efec7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" DROP CONSTRAINT "UQ_16835453b560c89b1d0246efec7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" DROP COLUMN "chatCompletionToken"`,
    );
  }
}
