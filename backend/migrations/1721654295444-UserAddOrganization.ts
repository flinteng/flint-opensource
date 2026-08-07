import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddOrganization1721654295444 implements MigrationInterface {
  name = 'UserAddOrganization1721654295444';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD CONSTRAINT "FK_c14f2c8f1393741aa8c087ca2f4" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP CONSTRAINT "FK_c14f2c8f1393741aa8c087ca2f4"`,
    );
  }
}
