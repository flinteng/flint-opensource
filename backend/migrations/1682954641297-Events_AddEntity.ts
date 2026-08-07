import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventsAddEntity1682954641297 implements MigrationInterface {
  name = 'EventsAddEntity1682954641297';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "event" ("id" SERIAL NOT NULL, "userAgent" character varying, "ipAddress" character varying, "organizationToken" character varying, "userToken" character varying, "giverToken" character varying, "receiverToken" character varying, "feedbackToken" character varying, "feedbackRequestToken" character varying, "campaignToken" character varying, "actionItemsToken" character varying, "documentToken" character varying, "oneOnOneToken" character varying, "ratingScoreToken" character varying, "taskToken" character varying, "eventType" character varying, "numberValue" integer, "numberValueType" character varying, "numberValue2" integer, "numberValue2Type" character varying, "numberValue3" integer, "numberValue3Type" character varying, "stringValue" character varying, "stringValueType" character varying, "stringValue2" character varying, "stringValue2Type" character varying, "stringValue3" character varying, "stringValue3Type" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_30c2f3bbaf6d34a55f8ae6e4614" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "event"`);
  }
}
