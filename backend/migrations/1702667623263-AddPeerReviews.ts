import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPeerReviews1702667623263 implements MigrationInterface {
  name = 'AddPeerReviews1702667623263';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "peer_review" ("token" character varying NOT NULL, "organizationToken" character varying, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, "requestPeersDate" TIMESTAMP, "peersSelectedDate" TIMESTAMP, "peersApprovedDate" TIMESTAMP, "userToken" character varying, CONSTRAINT "PK_eb0c2c668ff678e0e8f84393b9c" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "peer_review" ADD CONSTRAINT "FK_b2fc666a2bef20423eafb5c5866" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "peer_review" DROP CONSTRAINT "FK_b2fc666a2bef20423eafb5c5866"`,
    );
    await queryRunner.query(`DROP TABLE "peer_review"`);
  }
}
