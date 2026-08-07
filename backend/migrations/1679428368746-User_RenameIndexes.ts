import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserRenameIndexes1679428368746 implements MigrationInterface {
  name = 'UserRenameIndexes1679428368746';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_peers_user" DROP CONSTRAINT "FK_c648f4b078b83adfefe671ed342"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_peers_user" DROP CONSTRAINT "FK_0412deb400029cdef4fcd1e8fbc"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c648f4b078b83adfefe671ed34"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0412deb400029cdef4fcd1e8fb"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2bc5124a5744c34a53327734fa" ON "user_peers_user" ("userToken_1") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fea35d8a6f19641689f61152d0" ON "user_peers_user" ("userToken_2") `,
    );
    await queryRunner.query(
      `ALTER TABLE "user_peers_user" ADD CONSTRAINT "FK_2bc5124a5744c34a53327734fa7" FOREIGN KEY ("userToken_1") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_peers_user" ADD CONSTRAINT "FK_fea35d8a6f19641689f61152d03" FOREIGN KEY ("userToken_2") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_peers_user" DROP CONSTRAINT "FK_fea35d8a6f19641689f61152d03"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_peers_user" DROP CONSTRAINT "FK_2bc5124a5744c34a53327734fa7"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fea35d8a6f19641689f61152d0"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_2bc5124a5744c34a53327734fa"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0412deb400029cdef4fcd1e8fb" ON "user_peers_user" ("userToken_2") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c648f4b078b83adfefe671ed34" ON "user_peers_user" ("userToken_1") `,
    );
    await queryRunner.query(
      `ALTER TABLE "user_peers_user" ADD CONSTRAINT "FK_0412deb400029cdef4fcd1e8fbc" FOREIGN KEY ("userToken_2") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_peers_user" ADD CONSTRAINT "FK_c648f4b078b83adfefe671ed342" FOREIGN KEY ("userToken_1") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }
}
