import { UsersService } from '@backend/users/users.service';
import { Test } from '@nestjs/testing';
import { IUser, OrganizationToken } from '@shared/types';

import {
  ICommonWorkItem,
  UserReferenceReplacer,
} from './UserReferenceReplacer';

describe('UserReferenceReplacer', () => {
  test('explicit user tag', async () => {
    const replacer = await inject({
      U123: 'Alice Apple',
    });

    const allRaw: ICommonWorkItem[] = [
      {
        task_title: '<@U123> did work',
        supporting_work_tasks: ['<@U123> did specific work'],
      },
    ];
    const replaced = await replacer.replaceSlackReferences('o_123', allRaw);
    const item = replaced[0];
    expect(item.task_title).toBe('Alice Apple did work');
    expect(item.supporting_work_tasks[0]).toBe('Alice Apple did specific work');
  });

  test('possible user replaced when exists', async () => {
    const replacer = await inject({
      U123: 'Alice Apple',
    });

    const allRaw: ICommonWorkItem[] = [
      {
        task_title: 'U123 did work on secret project codename U123ABC',
        supporting_work_tasks: [
          "U123's secret project.",
          'The best employee is U123.',
        ],
      },
    ];
    const replaced = await replacer.replaceSlackReferences('o_123', allRaw);
    const item = replaced[0];
    expect(item.task_title).toBe(
      'Alice Apple did work on secret project codename U123ABC',
    );
    expect(item.supporting_work_tasks[0]).toBe("Alice Apple's secret project.");
    expect(item.supporting_work_tasks[1]).toBe(
      'The best employee is Alice Apple.',
    );
  });
});

const inject = async (
  // slackId -> name
  nameBySlackId?: Record<string, string>,
): Promise<UserReferenceReplacer> => {
  return await Test.createTestingModule({
    providers: [
      UserReferenceReplacer,
      {
        provide: UsersService,
        useValue: {
          getManyBySlackId: (
            _: OrganizationToken,
            slackIds: string[],
          ): Array<Pick<IUser, 'name' | 'slackId'>> => {
            if (!nameBySlackId) {
              return [];
            }
            return slackIds
              .map((slackId) => {
                const name = nameBySlackId[slackId];
                if (!name) {
                  return null;
                }

                return {
                  slackId,
                  name,
                };
              })
              .filter((user) => !!user);
          },
        },
      },
    ],
  })
    .compile()
    .then((moduleRef) =>
      moduleRef.get<UserReferenceReplacer>(UserReferenceReplacer),
    );
};
