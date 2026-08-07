import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactAddBedrockRunToken1729178690090
  implements MigrationInterface
{
  name = 'ImpactAddBedrockRunToken1729178690090';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" ADD "bedrockRunToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" DROP COLUMN "bedrockRunToken"`,
    );
  }
}
