import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignmentIndicatorCreate1717099367182
  implements MigrationInterface
{
  name = 'AlignmentIndicatorCreate1717099367182';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "alignment_indicator" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "managerToken" character varying NOT NULL, "type" character varying NOT NULL, "state" character varying NOT NULL, "lastEvaluatedDate" TIMESTAMP NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_c1085028f6ca70694600375ba21" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" ADD CONSTRAINT "fk_alignment_indicator_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" DROP CONSTRAINT "fk_alignment_indicator_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "alignment_indicator"`);
  }
}
