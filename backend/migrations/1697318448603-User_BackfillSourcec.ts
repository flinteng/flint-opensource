/* eslint-disable @typescript-eslint/no-empty-function */
import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserBackfillSourcec1697318448603 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    queryRunner.query(`update "user" 
        set source = case when "slackId" is not null then 'SLACK' else 'MANUAL' end        
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {}
}
