import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddPeers1679061376516 implements MigrationInterface {
  name = 'UserAddPeers1679061376516';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "user_peers_user" ("userToken_1" character varying NOT NULL, "userToken_2" character varying NOT NULL, CONSTRAINT "PK_dc3b4369485d7dfc2e1680d4692" PRIMARY KEY ("userToken_1", "userToken_2"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c648f4b078b83adfefe671ed34" ON "user_peers_user" ("userToken_1") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0412deb400029cdef4fcd1e8fb" ON "user_peers_user" ("userToken_2") `,
    );
    await queryRunner.query(
      `ALTER TABLE "user_peers_user" ADD CONSTRAINT "FK_c648f4b078b83adfefe671ed342" FOREIGN KEY ("userToken_1") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_peers_user" ADD CONSTRAINT "FK_0412deb400029cdef4fcd1e8fbc" FOREIGN KEY ("userToken_2") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_peers_user" DROP CONSTRAINT "FK_0412deb400029cdef4fcd1e8fbc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_peers_user" DROP CONSTRAINT "FK_c648f4b078b83adfefe671ed342"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0412deb400029cdef4fcd1e8fb"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c648f4b078b83adfefe671ed34"`,
    );
    await queryRunner.query(`DROP TABLE "user_peers_user"`);
  }
}
