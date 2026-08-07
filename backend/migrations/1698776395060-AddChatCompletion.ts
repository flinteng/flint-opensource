import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddChatCompletion1698776395060 implements MigrationInterface {
  name = 'AddChatCompletion1698776395060';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "chat_completion" ("token" character varying NOT NULL, "prompt" jsonb, "organizationToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "response" character varying, "responseDate" TIMESTAMP, CONSTRAINT "PK_38aa6270b9f1f2f675e0c90c9a6" PRIMARY KEY ("token"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "chat_completion"`);
  }
}
