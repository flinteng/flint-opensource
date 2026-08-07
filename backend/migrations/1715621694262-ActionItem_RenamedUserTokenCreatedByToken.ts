import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActionItemRenamedUserTokenCreatedByToken1715621694262
  implements MigrationInterface
{
  name = 'ActionItemRenamedUserTokenCreatedByToken1715621694262';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "action_item" DROP CONSTRAINT "FK_da472d5ecdfd10dec9060b34408"`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" RENAME COLUMN "userToken" TO "createdByToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" ADD CONSTRAINT "FK_9bc8347f006ee21cd2c3daa82b5" FOREIGN KEY ("createdByToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "action_item" DROP CONSTRAINT "FK_9bc8347f006ee21cd2c3daa82b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" RENAME COLUMN "createdByToken" TO "userToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" ADD CONSTRAINT "FK_da472d5ecdfd10dec9060b34408" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
