import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOnesDrop1688399225193 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('action_item');
    await queryRunner.dropTable('document_users_user');
    await queryRunner.dropTable('one_on_one_documents_document');
    await queryRunner.dropTable('one_on_one');
    await queryRunner.dropTable('document');
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
