import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactNotNullUser1697548944346 implements MigrationInterface {
  name = 'ImpactNotNullUser1697548944346';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" DROP CONSTRAINT "FK_a74ad6c1a7ceb07d6741ad569e3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "impact" ALTER COLUMN "userToken" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "impact" ADD CONSTRAINT "FK_a74ad6c1a7ceb07d6741ad569e3" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" DROP CONSTRAINT "FK_a74ad6c1a7ceb07d6741ad569e3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "impact" ALTER COLUMN "userToken" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "impact" ADD CONSTRAINT "FK_a74ad6c1a7ceb07d6741ad569e3" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
