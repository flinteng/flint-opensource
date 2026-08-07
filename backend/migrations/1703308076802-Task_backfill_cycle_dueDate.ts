import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskBackfillCycleDueDate1703308076802
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
        update task t 
        set "dueDate" = rc."managerReviewEndDate" 
        from reflection r
        join review_cycle rc ON r."reviewCycleToken" = rc."token" 
        where r."authorToken" <> r."receiverToken"  /* Manager reviews have different author / receivers. */
        and t."reflectionToken" is not null and r."reviewCycleToken" is not null and r."token" = t."reflectionToken" ;
    `);
    await queryRunner.query(`
        update task t 
        set "dueDate" = rc."selfReviewEndDate" 
        from reflection r
        join review_cycle rc ON r."reviewCycleToken" = rc."token" 
        where r."authorToken" = r."receiverToken" 
        and t."reflectionToken" is not null and r."reviewCycleToken" is not null and r."token" = t."reflectionToken" ;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
