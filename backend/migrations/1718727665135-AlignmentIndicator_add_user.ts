import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignmentIndicatorAddUser1718727665135
  implements MigrationInterface
{
  name = 'AlignmentIndicatorAddUser1718727665135';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" ADD CONSTRAINT "fk_alignment_indicator_userToken" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "alignment_indicator" DROP CONSTRAINT "fk_alignment_indicator_userToken"`,
    );
  }
}
