import { MigrationInterface, QueryRunner } from 'typeorm';

export class HistoricalAlignmentIndicatorCreate1717099411853
  implements MigrationInterface
{
  name = 'HistoricalAlignmentIndicatorCreate1717099411853';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "historical_alignment_indicator" ("token" character varying NOT NULL, "alignmentIndicatorToken" character varying NOT NULL, "organizationToken" character varying NOT NULL, "userToken" character varying NOT NULL, "managerToken" character varying NOT NULL, "type" character varying NOT NULL, "state" character varying NOT NULL, "lastEvaluatedDate" TIMESTAMP NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_694d5a9296e1dbf38aeaf375fa5" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "historical_alignment_indicator" ADD CONSTRAINT "fk_historical_alignment_indicator_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "historical_alignment_indicator" DROP CONSTRAINT "fk_historical_alignment_indicator_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "historical_alignment_indicator"`);
  }
}
