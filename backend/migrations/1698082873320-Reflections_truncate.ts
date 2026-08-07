import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionsTruncate1698082873320 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `TRUNCATE TABLE reflection, reflection_tags, reflection_accomplishments;`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be reversed.
  }
}
