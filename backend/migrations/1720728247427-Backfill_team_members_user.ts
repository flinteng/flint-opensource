import { MigrationInterface, QueryRunner } from 'typeorm';

export class BackfillTeamMembersUser1720728247427
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
        insert into team_members_user("teamToken", "userToken")
        select "teamToken", token as "userToken"  from "user" u where "teamToken" is not null
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {}
}
