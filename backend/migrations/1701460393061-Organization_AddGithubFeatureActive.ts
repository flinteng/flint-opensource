import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddGithubFeatureActive1701460393061
  implements MigrationInterface
{
  name = 'OrganizationAddGithubFeatureActive1701460393061';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "githubFeatureActive" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "githubFeatureActive"`,
    );
  }
}
