import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUniqueFeatureEntityToFeatureOverride1690992063275
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feature_override" ADD CONSTRAINT "unq_feature_entity_token" UNIQUE ("feature", "entityToken")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feature_override" DROP CONSTRAINT "unq_feature_entity_token"`,
    );
  }
}
