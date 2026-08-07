import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActivityEventAddRelationshipToken1725554897364
  implements MigrationInterface
{
  name = 'ActivityEventAddRelationshipToken1725554897364';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "activity_event" ADD "relationshipToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "activity_event" DROP COLUMN "relationshipToken"`,
    );
  }
}
