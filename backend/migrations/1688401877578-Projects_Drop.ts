import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProjectsDrop1688401877578 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "FK_42c04a0e35bb9a8bf4485b24cf8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" DROP CONSTRAINT "FK_c30c8fe57cc8d085ae6d99a1c09"`,
    );
    await queryRunner.query(
      `ALTER TABLE "health_check" DROP CONSTRAINT "FK_d77fe26b8c2d566fffe0537318d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "project_update" DROP CONSTRAINT "FK_3bfc6517edb520e347fc8871e8f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" DROP COLUMN "healthCheckToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" DROP COLUMN "healthCheckToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "health_check" DROP COLUMN "projectToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "project_update" DROP COLUMN "projectToken"`,
    );
    await queryRunner.dropTable('health_check');
    await queryRunner.dropTable('project_members_user');
    await queryRunner.dropTable('project_update');
    await queryRunner.dropTable('project');
    await queryRunner.dropTable('survey_questions_question');
    await queryRunner.dropTable('survey');
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
