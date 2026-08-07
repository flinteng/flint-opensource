import { Feedback } from '@backend/feedback/feedback.entity';
import { FeedbackType, FeedbackVisibility } from '@shared/types';
import { In, MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackDeleteEmptyFeedback1695393489563
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const repository = queryRunner.manager.getRepository(Feedback);
    const results = await repository.find({
      where: {
        type: In([
          FeedbackType.OPEN_ENDED,
          FeedbackType.FEEDBACK,
          FeedbackType.TEMPLATE,
        ]),
        visibility: In([
          FeedbackVisibility.MANAGER_ONLY,
          FeedbackVisibility.RECEIVER_MANAGER,
          FeedbackVisibility.RECEIVER_ONLY,
        ]),
      },
      relations: ['responses'],
      // only load the response ids, not all the fields (including text).
      loadRelationIds: true,
    });
    const deadFeedback = results.filter(
      (feedback) => feedback.responses.length == 0,
    );
    await repository.softRemove(deadFeedback);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
