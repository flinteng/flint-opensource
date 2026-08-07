import { MigrationInterface, QueryRunner } from 'typeorm';

export class CampaignAddType1678290685597 implements MigrationInterface {
  name = 'CampaignAddType1678290685597';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "campaign" ADD "type" character varying`,
    );
    // const repository = queryRunner.manager.getRepository(Campaign);
    // await repository.update({}, { type: CampaignType.PEER_RATING });
    await queryRunner.query(`ALTER TABLE "campaign" ALTER "type" SET NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "campaign" DROP COLUMN "type"`);
  }
}
