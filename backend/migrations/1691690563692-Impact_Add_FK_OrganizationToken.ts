import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactAddFKOrganizationToken1691690563692
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" ADD CONSTRAINT "fk_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" DROP CONSTRAINT "FK_63827970ded8757b97a646afbaa"`,
    );
  }
}
