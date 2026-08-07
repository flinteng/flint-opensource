import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionBackfillSharedDate1698692817611
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    queryRunner.query(
      `UPDATE reflection r SET "sharedDate" = "updatedDate" WHERE "state"='COMPLETE';`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
