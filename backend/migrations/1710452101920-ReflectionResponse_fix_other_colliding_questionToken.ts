import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionResponseFixOtherCollidingQuestionToken1710452101920
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Updates manager reviews (authorToken <> receiverToken)
    // that have a question token of `q_2024_01_ffix_mgr_supp`
    // to `q_2024_01_ffix_mgr_thank_person` to fix the self
    // and manager reviews that are colliding.
    await queryRunner.query(`update reflection_response rr
            set "questionToken" = 'q_2024_01_ffix_mgr_thank_person'
            from reflection r
            where r."token"  = rr."reflectionToken" 
            and rr."questionToken" = 'q_2024_01_ffix_mgr_supp'
            and r."authorToken" <> r."receiverToken" `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
