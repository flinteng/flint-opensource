import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUpwardReview1729866946974 implements MigrationInterface {
  name = 'AddUpwardReview1729866946974';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "upward_review" ("token" character varying NOT NULL, "reviewCycleToken" character varying, "organizationToken" character varying, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, "reportsApprovedDate" TIMESTAMP, "feedbackRequestedDate" TIMESTAMP, "feedbackReleasedDate" TIMESTAMP, "userToken" character varying, "managerToken" character varying, CONSTRAINT "PK_15b0711bbbce04c25c04aefdee0" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "upward_review_approved_reports_user" ("upwardReviewToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_51f663dd28c7bd3b1a8747ba6d7" PRIMARY KEY ("upwardReviewToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_111e82f1a190ed54d1f9a23767" ON "upward_review_approved_reports_user" ("upwardReviewToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_38eea24cc8c7ea4a71aa717e83" ON "upward_review_approved_reports_user" ("userToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "upwardReviewCycleEnabled" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "upwardReviewQuestionSetToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "upwardReviewCycleStarted" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "upwardReviewFeedbackRequested" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "reportApprovalStartDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "reportApprovalEndDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "upwardFeedbackStartDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "upwardFeedbackEndDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "upward_review" ADD CONSTRAINT "FK_1dc31aa32451d17e25b342eba30" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "upward_review" ADD CONSTRAINT "FK_aa834ee426faec55c0548f91e24" FOREIGN KEY ("managerToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "upward_review" ADD CONSTRAINT "FK_8d1578bae5d304eb9b8b584f8fe" FOREIGN KEY ("reviewCycleToken") REFERENCES "review_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "upward_review_approved_reports_user" ADD CONSTRAINT "FK_111e82f1a190ed54d1f9a23767c" FOREIGN KEY ("upwardReviewToken") REFERENCES "upward_review"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "upward_review_approved_reports_user" ADD CONSTRAINT "FK_38eea24cc8c7ea4a71aa717e837" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "upward_review_approved_reports_user" DROP CONSTRAINT "FK_38eea24cc8c7ea4a71aa717e837"`,
    );
    await queryRunner.query(
      `ALTER TABLE "upward_review_approved_reports_user" DROP CONSTRAINT "FK_111e82f1a190ed54d1f9a23767c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "upward_review" DROP CONSTRAINT "FK_8d1578bae5d304eb9b8b584f8fe"`,
    );
    await queryRunner.query(
      `ALTER TABLE "upward_review" DROP CONSTRAINT "FK_aa834ee426faec55c0548f91e24"`,
    );
    await queryRunner.query(
      `ALTER TABLE "upward_review" DROP CONSTRAINT "FK_1dc31aa32451d17e25b342eba30"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "upwardFeedbackEndDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "upwardFeedbackStartDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "reportApprovalEndDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "reportApprovalStartDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "upwardReviewFeedbackRequested"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "upwardReviewCycleStarted"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "upwardReviewQuestionSetToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "upwardReviewCycleEnabled"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_38eea24cc8c7ea4a71aa717e83"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_111e82f1a190ed54d1f9a23767"`,
    );
    await queryRunner.query(`DROP TABLE "upward_review_approved_reports_user"`);
    await queryRunner.query(`DROP TABLE "upward_review"`);
  }
}
