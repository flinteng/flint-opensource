import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockChannelInfoCreate1732307442002
  implements MigrationInterface
{
  name = 'BedrockChannelInfoCreate1732307442002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "bedrock_channel_info" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "lastUpdateScheduled" TIMESTAMP, "lastUpdated" TIMESTAMP, "channels" jsonb, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_362877659550657317d24462e34" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_channel_info" ADD CONSTRAINT "fk_bedrock_channel_info_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_channel_info" DROP CONSTRAINT "fk_bedrock_channel_info_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "bedrock_channel_info"`);
  }
}
