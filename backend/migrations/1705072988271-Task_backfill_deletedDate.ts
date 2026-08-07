import { MigrationInterface, QueryRunner } from 'typeorm';

export class TaskBackfillDeletedDate1705072988271
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`update public.task t 
        set "deletedDate" = r."deletedDate" 
        from reflection r 
        where t."reflectionToken" = r."token" 
        and r."deletedDate" is not null and t."deletedDate" is null;`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
