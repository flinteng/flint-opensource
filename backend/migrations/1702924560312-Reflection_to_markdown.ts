import html2markdown from '@backend/common/html2markdown';
import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionToMarkdown1702924560312 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const results = await queryRunner.query(
      'select "token", "textContext", "privateNote" from reflection',
    );
    for (const { token, textContext, privateNote } of results) {
      await queryRunner.query(
        'UPDATE reflection SET "textContext" = $1, "privateNote" = $2 WHERE "token" = $3',
        [
          html2markdown.translate(textContext),
          html2markdown.translate(privateNote),
          token,
        ],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
