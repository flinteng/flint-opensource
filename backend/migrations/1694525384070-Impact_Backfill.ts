import { Comment } from '@backend/comments/comment.entity';
import { Feedback } from '@backend/feedback/feedback.entity';
import { QuestionResponse } from '@backend/questions/question_response.entity';
import { Reaction } from '@backend/reactions/reaction.entity';
import {
  FeedbackType,
  FeedbackVisibility,
  OrganizationToken,
  UserToken,
} from '@shared/types';
import { groupBy } from 'lodash';
import { In, IsNull, MigrationInterface, Not, QueryRunner, Raw } from 'typeorm';

export class ImpactBackfill1694525384070 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const feedbackRepository = queryRunner.manager.getRepository(Feedback);
    const questionResponseRepository =
      queryRunner.manager.getRepository(QuestionResponse);
    const reactionRepository = queryRunner.manager.getRepository(Reaction);
    const commentsRepository = queryRunner.manager.getRepository(Comment);

    const allImpactFeedback = await feedbackRepository.find({
      where: {
        type: FeedbackType.OPEN_ENDED,
        text: Not(IsNull()),
        entityToken: Raw((alias) => `starts_with(${alias}, 'i_')`),
      },
      withDeleted: true,
      relations: ['responses'],
    });
    const groupedFeedback = groupBy(
      allImpactFeedback,
      (f) => `${f.organizationToken}:${f.entityToken}`,
    );
    for (const key of Object.keys(groupedFeedback)) {
      const [organizationToken, impactToken] = key.split(':');

      const impactFeedback = groupedFeedback[key];

      const impactFeedbackByGiver = groupBy(impactFeedback, 'giverToken');
      for (const giverToken of Object.keys(impactFeedbackByGiver)) {
        const giverFeedback = impactFeedbackByGiver[giverToken];
        const giverFeedbackTokens = giverFeedback.map((f) => f.token);

        // Create a new parent feedback row per giver to attach new QuestionResponses to.
        const parentFeedback = feedbackRepository.create({
          token: Feedback.generateToken(),
          organizationToken: organizationToken as OrganizationToken,
          receiverToken: giverFeedback[0].receiverToken,
          giverToken: giverToken as UserToken,
          text: null,
          questionToken: null,
          type: FeedbackType.OPEN_ENDED,
          // Feedback.visibility will be removed in a follow up, in the mean time this should make problems more obvious.
          visibility: FeedbackVisibility.MANAGER_ONLY,
          entityToken: impactToken,
          createdDate: giverFeedback[0].createdDate,
        });
        await feedbackRepository.save(parentFeedback);

        const allComments = await commentsRepository.find({
          where: {
            entityToken: In(giverFeedbackTokens),
          },
          withDeleted: true,
        });
        const commentsByFeedback = groupBy(allComments, 'entityToken');

        const allReactions = await reactionRepository.findBy({
          entityToken: In([
            ...giverFeedbackTokens,
            ...allComments.map((c) => c.token),
          ]),
        });
        const reactionsByToken = groupBy(allReactions, 'entityToken');

        // Create one `QuestionResponse` for each `Feedback` with identical
        // reactions and comments.
        for (const feedback of giverFeedback) {
          const questionResponse = questionResponseRepository.create({
            token: QuestionResponse.generateToken(),
            organizationToken: organizationToken as OrganizationToken,
            questionToken: feedback.questionToken,
            feedback: parentFeedback,
            text: feedback.text,
            visibility: feedback.visibility,
            createdDate: feedback.createdDate,
            updatedDate: feedback.updatedDate,
            deletedDate: feedback.deletedDate,
          });
          await questionResponseRepository.save(questionResponse);

          // Backfill comments, which may have reactions.
          const backfillReactions = [];

          const comments = commentsByFeedback[feedback.token];
          if (comments) {
            const backfillComments = [];
            for (const comment of comments) {
              const newCommentToken = Comment.generateToken();
              backfillComments.push({
                ...comment,
                token: newCommentToken,
                entityToken: questionResponse.token,
              });
              const commentReactions = reactionsByToken[comment.token];
              if (commentReactions) {
                for (const reaction of commentReactions) {
                  backfillReactions.push({
                    ...reaction,
                    entityToken: newCommentToken,
                  });
                }
              }
            }
            await commentsRepository.insert(backfillComments);
          }
          // Backfill reactions for both comments and QuestionResponse.
          const feedbackReactions = reactionsByToken[feedback.token];
          if (feedbackReactions) {
            for (const reaction of feedbackReactions) {
              backfillReactions.push({
                ...reaction,
                entityToken: questionResponse.token,
              });
            }
          }

          await reactionRepository.insert(backfillReactions);
        }

        await feedbackRepository.softRemove(
          giverFeedback.filter((f) => !f.deletedDate),
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // cannot be safely reverted
  }
}
