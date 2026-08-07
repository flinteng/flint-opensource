import { CommentsService } from '@backend/comments/comments.service';
import { FeedbackService } from '@backend/feedback/feedback.service';
import { Organization } from '@backend/organizations/organization.entity';
import { User } from '@backend/users/user.entity';
import { UsersService } from '@backend/users/users.service';
import { Test } from '@nestjs/testing';
import { IManagerImpactSummaryMetrics } from '@shared/impacts';
import { MockFunctionMetadata, ModuleMocker } from 'jest-mock';
import { groupBy } from 'lodash';

import { Impact } from './impact.entity';
import { ImpactsService } from './impacts.service';
import { ImpactsSummaryService } from './impacts_summary.service';

const moduleMocker = new ModuleMocker(global);

const fromDate = new Date(2023, 0, 0);
const toDate = new Date(2023, 0, 6);

const user1 = {
  token: User.generateToken(),
};
const impact1 = {
  token: Impact.generateToken(),
  createdDate: new Date(2023, 0, 5, 23, 59, 59, 999),
  user: user1,
};

const user2 = {
  token: User.generateToken(),
};
const impact2 = {
  token: Impact.generateToken(),
  createdDate: new Date(2023, 0, 1),
  user: user2,
};
const impact3 = {
  token: Impact.generateToken(),
  createdDate: new Date(2023, 0, 0),
  user: user2,
};

const user3 = {
  token: User.generateToken(),
};
const impact4 = {
  token: Impact.generateToken(),
  createdDate: new Date(2023, 0, 0),
  user: user3,
};

describe('ImpactsSummaryService', () => {
  describe('manager weekly summary', () => {
    it('should compute overflow statistics when there are more impact entries than allowed', async () => {
      const service = await injectService({
        usersService: {
          getReports: jest.fn().mockResolvedValue([user1, user2]),
        },
        impactsService: {
          findByUserTokens: jest
            .fn()
            .mockResolvedValueOnce([impact1, impact2, impact3]),
        },
        feedbackService: noOpFeedbackService(),
        commentsService: noOpCommentsService(),
      });
      const maxEntries = 1;

      const summary = await service.generateManagerWeeklySummary(
        Organization.generateToken(),
        User.generateToken(),
        fromDate,
        toDate,
        maxEntries,
      );

      expect(summary.fromDate).toEqual(fromDate);
      expect(summary.toDate).toEqual(toDate);
      expect(summary.metrics).toHaveLength(maxEntries);

      // 2 overflowing impact entries, but both are created by the same user.
      expect(summary.overflowMetrics.overflowCount).toEqual(2);
      expect(summary.overflowMetrics.overflowUsers).toHaveLength(1);
    });

    it('should return multiple new impact entries when there is no overflow', async () => {
      const service = await injectService({
        usersService: {
          getReports: jest.fn().mockResolvedValue([user2]),
        },
        impactsService: {
          findByUserTokens: jest.fn().mockResolvedValueOnce([impact2, impact3]),
        },
        feedbackService: noOpFeedbackService(),
        commentsService: noOpCommentsService(),
      });
      const maxEntries = 2;
      const summary = await service.generateManagerWeeklySummary(
        Organization.generateToken(),
        User.generateToken(),
        fromDate,
        toDate,
        maxEntries,
      );

      expect(summary.fromDate).toEqual(fromDate);
      expect(summary.toDate).toEqual(toDate);
      expect(summary.metrics).toHaveLength(maxEntries);

      // Impacts should be sorted by createdDate in descending order.
      expect(summary.metrics.map((metrics) => metrics.impact.token)).toEqual([
        impact2.token,
        impact3.token,
      ]);

      expect(summary.overflowMetrics.overflowCount).toEqual(0);
      expect(summary.overflowMetrics.overflowUsers).toHaveLength(0);
    });
  });

  it('should include counts for both new and old entries', async () => {
    const impact1FeedbackCount = 1;
    const impact1CommentCount = 2;
    const impact4FeedbackCount = 3;
    const impact4CommentCount = 4;

    const service = await injectService({
      usersService: {
        getReports: jest.fn().mockResolvedValue([user1, user3]),
      },
      impactsService: {
        findByUserTokens: jest.fn().mockResolvedValueOnce([impact1]),
        findAllByTokens: jest.fn().mockResolvedValueOnce([impact4]),
      },
      feedbackService: {
        countByEntity: jest.fn().mockResolvedValueOnce(
          new Map([
            [impact1.token, impact1FeedbackCount],
            [impact4.token, impact4FeedbackCount],
          ]),
        ),
      },
      commentsService: {
        countByImpact: jest.fn().mockResolvedValueOnce(
          new Map([
            [impact1.token, impact1CommentCount],
            [impact4.token, impact4CommentCount],
          ]),
        ),
      },
    });
    const maxEntries = 2;
    const summary = await service.generateManagerWeeklySummary(
      Organization.generateToken(),
      User.generateToken(),
      fromDate,
      toDate,
      maxEntries,
    );

    expect(summary.fromDate).toEqual(fromDate);
    expect(summary.toDate).toEqual(toDate);
    expect(summary.metrics).toHaveLength(maxEntries);

    const metricsByImpact: Record<string, IManagerImpactSummaryMetrics[]> =
      groupBy(summary.metrics, 'impact.token');

    expect(metricsByImpact[impact1.token]).toBeDefined();
    expect(metricsByImpact[impact1.token][0]).toBeDefined();
    const impact1Metrics = metricsByImpact[impact1.token][0];

    expect(impact1Metrics.newFeedbackCount).toEqual(impact1FeedbackCount);
    expect(impact1Metrics.newCommentCount).toEqual(impact1CommentCount);
    expect(impact1Metrics.newImpactEntry).toStrictEqual(true);

    expect(metricsByImpact[impact4.token]).toBeDefined();
    expect(metricsByImpact[impact4.token][0]).toBeDefined();
    const impact4Metrics = metricsByImpact[impact4.token][0];

    expect(impact4Metrics.newFeedbackCount).toEqual(impact4FeedbackCount);
    expect(impact4Metrics.newCommentCount).toEqual(impact4CommentCount);
    expect(impact4Metrics.newImpactEntry).toStrictEqual(false);

    // expect no overflow.
    expect(summary.overflowMetrics.overflowCount).toEqual(0);
    expect(summary.overflowMetrics.overflowUsers).toHaveLength(0);
  });
});

interface TestingModuleProps {
  usersService: any;
  impactsService: any;
  feedbackService: any;
  commentsService: any;
}

async function injectService({
  usersService,
  impactsService,
  feedbackService,
  commentsService,
}: TestingModuleProps): Promise<ImpactsSummaryService> {
  return await Test.createTestingModule({
    providers: [
      ImpactsSummaryService,
      {
        provide: UsersService,
        useValue: usersService,
      },
      {
        provide: ImpactsService,
        useValue: impactsService,
      },
      {
        provide: FeedbackService,
        useValue: feedbackService,
      },
      {
        provide: CommentsService,
        useValue: commentsService,
      },
    ],
  })
    .useMocker((token) => {
      if (typeof token === 'function') {
        const mockMetadata = moduleMocker.getMetadata(
          token,
        ) as MockFunctionMetadata<any, any>;
        const Mock = moduleMocker.generateFromMetadata(mockMetadata);
        return new Mock();
      }
    })
    .compile()
    .then((moduleRef) =>
      moduleRef.get<ImpactsSummaryService>(ImpactsSummaryService),
    );
}

function noOpFeedbackService(): any {
  return {
    countByEntity: jest.fn().mockResolvedValueOnce(new Map<string, number>()),
  };
}

function noOpCommentsService(): any {
  return {
    countByImpact: jest.fn().mockResolvedValueOnce(new Map<string, number>()),
  };
}
