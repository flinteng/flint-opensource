import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddMinSourceFeedback1682263682746
  implements MigrationInterface
{
  name = 'OrganizationAddMinSourceFeedback1682263682746';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "minSourceFeedbackPeers" integer NOT NULL DEFAULT '4'`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "minSourceFeedbackPeerRatings" integer NOT NULL DEFAULT '2'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "minSourceFeedbackPeerRatings"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "minSourceFeedbackPeers"`,
    );
  }
}
