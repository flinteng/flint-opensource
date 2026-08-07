import { EventsService } from '@backend/events/events.service';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createCommentAddedEvent } from '@shared/events';
import { ImpactToken } from '@shared/impacts';
import {
  FeedbackVisibility,
  IOrganizationMember,
  OrganizationToken,
  UserToken,
} from '@shared/types';
import {
  And,
  Between,
  In,
  LessThan,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';

import { Comment } from './comment.entity';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment) private readonly comments: Repository<Comment>,
    private readonly eventsService: EventsService,
  ) {}

  async add(author: IOrganizationMember, text: string, entityToken: string) {
    const token = Comment.generateToken();

    await this.comments.insert({
      organizationToken: author.organizationToken,
      authorToken: author.token,
      text,
      entityToken,
      token,
    });

    await this.eventsService.record(
      createCommentAddedEvent(
        author.organizationToken,
        author.token,
        token,
        entityToken,
      ),
    );

    return await this.getByToken(token);
  }

  delete(token: string) {
    return this.comments.softDelete({
      token,
    });
  }

  deleteByEntity(entityToken: string) {
    return this.comments.softDelete({
      entityToken,
    });
  }

  async update(token: string, text: string) {
    const comment = await this.getByToken(token);
    comment.text = text;
    await this.comments.save(comment);
    return comment;
  }

  getByToken(token: string) {
    return this.comments.findOne({
      where: { token },
      relations: { author: true },
    });
  }

  findByEntity(entityToken: string, organizationToken?: OrganizationToken) {
    return this.comments.find({
      where: { entityToken, organizationToken },
      order: { createdDate: 'ASC' },
      relations: {
        author: true,
      },
    });
  }

  findByEntities(entityTokens: string[]) {
    return this.comments.find({
      where: { entityToken: In(entityTokens) },
      order: { createdDate: 'ASC' },
    });
  }

  countBetween(from: Date, to: Date, organizationTokens?: OrganizationToken[]) {
    return this.comments.count({
      where: {
        createdDate: Between(from, to),
        organizationToken: organizationTokens
          ? In(organizationTokens)
          : undefined,
      },
    });
  }

  async countByImpact(
    impactAuthors: UserToken[],
    fromDate: Date,
    toDate: Date,
    visibility: FeedbackVisibility[],
  ): Promise<Map<string, number>> {
    const directImpactComments = await this.comments
      .createQueryBuilder('comment')
      .select('impact.token', 'impactToken')
      .addSelect('COUNT(*)', 'count')
      .where({
        createdDate: And(MoreThanOrEqual(fromDate), LessThan(toDate)),
      })
      .andWhere('impact.userToken IN (:...impactAuthors)', { impactAuthors })
      .innerJoin('impact', 'impact', 'impact.token = comment.entityToken')
      .groupBy('impact.token')
      .getRawMany<IImpactCountQueryResult>();

    const impactCommentsViaFeedback = await this.comments
      .createQueryBuilder('comment')
      .select('impact.token', 'impactToken')
      .addSelect('COUNT(*)', 'count')
      .where({
        createdDate: And(MoreThanOrEqual(fromDate), LessThan(toDate)),
      })
      .andWhere('feedback.visibility IN (:...visibility)', { visibility })
      .andWhere('impact.userToken IN (:...impactAuthors)', { impactAuthors })
      .innerJoin('feedback', 'feedback', 'feedback.token = comment.entityToken')
      .innerJoin('impact', 'impact', 'impact.token = feedback.entityToken')
      .groupBy('impact.token')
      .getRawMany<IImpactCountQueryResult>();

    return [...directImpactComments, ...impactCommentsViaFeedback].reduce(
      (map, row) => {
        const currentCount = map.get(row.impactToken) ?? 0;
        map.set(row.impactToken, currentCount + parseInt(row.count));
        return map;
      },
      new Map<string, number>(),
    );
  }

  async countCommentsByEntities(
    entityTokens: string[],
  ): Promise<Record<string, number>> {
    if (!entityTokens || entityTokens.length === 0) {
      return {};
    }

    const results = await this.comments
      .createQueryBuilder()
      .select('"entityToken"')
      .addSelect('COUNT(*)', 'count')
      .groupBy('"entityToken"')
      .where('"entityToken" IN (:...entityTokens)', { entityTokens })
      .getRawMany<{
        count: string;
        entityToken: string;
      }>();

    const commentCounts: Record<string, number> = {};
    for (const result of results) {
      commentCounts[result.entityToken] = parseInt(result.count);
    }
    return commentCounts;
  }

  async countCommentsByAuthors(
    authorTokens: UserToken[],
  ): Promise<Record<UserToken, number>> {
    if (!authorTokens || authorTokens.length === 0) {
      return {};
    }

    const results = await this.comments
      .createQueryBuilder()
      .select('"authorToken"')
      .addSelect('COUNT(*)', 'count')
      .groupBy('"authorToken"')
      .where('"authorToken" IN (:...authorTokens)', { authorTokens })
      .getRawMany<{
        count: string;
        authorToken: string;
      }>();

    const commentCounts: Record<string, number> = {};
    for (const result of results) {
      commentCounts[result.authorToken] = parseInt(result.count);
    }
    return commentCounts;
  }
}

interface IImpactCountQueryResult {
  impactToken: ImpactToken;
  count: string;
}
