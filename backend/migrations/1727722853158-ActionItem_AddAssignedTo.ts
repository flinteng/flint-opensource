import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActionItemAddAssignedTo1727722853158
  implements MigrationInterface
{
  name = 'ActionItemAddAssignedTo1727722853158';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "action_item" ADD "assignedToToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" ADD CONSTRAINT "FK_3791ace27b3054114150cfc5dd2" FOREIGN KEY ("assignedToToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "action_item" DROP CONSTRAINT "FK_3791ace27b3054114150cfc5dd2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" DROP COLUMN "assignedToToken"`,
    );
  }
}
