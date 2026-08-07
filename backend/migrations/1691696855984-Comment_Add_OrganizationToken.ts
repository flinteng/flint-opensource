import { MigrationInterface, QueryRunner } from 'typeorm';

export class CommentAddOrganizationToken1691696855984
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "comment" ADD "organizationToken" character varying DEFAULT NULL CONSTRAINT fk_comment_organizationToken REFERENCES organization (token) ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "comment" DROP COLUMN "organizationToken"`,
    );
  }
}
