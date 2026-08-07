import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactAddDescriptionMarkdown1702562536364
  implements MigrationInterface
{
  name = 'ImpactAddDescriptionMarkdown1702562536364';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" ADD "descriptionMarkdown" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" DROP COLUMN "descriptionMarkdown"`,
    );
  }
}
