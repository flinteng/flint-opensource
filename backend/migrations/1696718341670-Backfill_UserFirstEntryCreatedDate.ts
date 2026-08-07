import { MigrationInterface, QueryRunner } from 'typeorm';

export class BackfillUserFirstEntryCreatedDate1696718341670
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    queryRunner.query(`
            with t as (
                select distinct on (i."userToken")
                    i."userToken" as "userToken", i."createdDate" as "createdDate" 
                from impact i
                order by i."userToken", i."createdDate" ASC
            )
            update "user"
            set "firstEntryCreatedDate" = t."createdDate"
            from t
            where t."userToken" = "token"
        `);
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
