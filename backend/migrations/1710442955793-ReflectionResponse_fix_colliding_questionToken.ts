import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionResponseFixCollidingQuestionToken1710442955793
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Updates manager reviews (authorToken <> receiverToken)
    // that have a question token of `q_2024_02_ffix_perf`
    // to `q_2024_02_mgr_ffix_perf` to fix the self
    // and manager reviews that are colliding.
    await queryRunner.query(`update reflection_response rr
        set "questionToken" = 'q_2024_02_mgr_ffix_perf'
        from reflection r
        where r."token"  = rr."reflectionToken" 
        and rr."questionToken" = 'q_2024_02_ffix_perf'
        and r."authorToken" <> r."receiverToken" `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
