import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { OrganizationToken } from '@shared/types';

export interface ICommonWorkItem {
  task_title?: string;
  supporting_work_tasks?: string[];
}

@Injectable()
export class UserReferenceReplacer {
  private readonly USER_TAG_REGEX = /<@(?<slackId>U[0-9A-Z]+)>/g;
  private readonly POSSIBLE_TAG_REGEX =
    /(?<slackId>U[0-9A-Z]+)(?<end>\.|'|$|\s)/g;

  constructor(private readonly usersService: UsersService) {}

  /**
   * @returns A copy of the workItems in the same order that replaces slack references like `<@U12345>` with
   * the user's full name
   */
  async replaceSlackReferences<T extends ICommonWorkItem>(
    organizationToken: OrganizationToken,
    workItems: T[],
  ): Promise<T[]> {
    const allText: string[] = [];

    for (const item of workItems) {
      allText.push(item.task_title, ...item.supporting_work_tasks);
    }

    const slackIds: string[] = [];
    for (const text of allText) {
      for (const match of text.matchAll(this.USER_TAG_REGEX)) {
        const slackId = match.groups?.slackId;
        if (slackId) {
          slackIds.push(slackId);
        }
      }
      for (const match of text.matchAll(this.POSSIBLE_TAG_REGEX)) {
        const slackId = match.groups?.slackId;
        if (slackId) {
          slackIds.push(slackId);
        }
      }
    }

    const replacer = await this.createReplacer(organizationToken, slackIds);
    return workItems.map((item) => ({
      ...item,
      task_title: item.task_title ? replacer(item.task_title) : item.task_title,
      supporting_work_tasks: item.supporting_work_tasks
        ? item.supporting_work_tasks.map((task) => replacer(task))
        : item.supporting_work_tasks,
    }));
  }

  /**
   * @param allText An array of strings that may contain tagged slack users, like `<@U12345>`
   * @returns A function that takes a string and replaces any tagged slack users with the user's name.
   */
  private async createReplacer(
    organizationToken: OrganizationToken,
    slackIds: string[],
  ): Promise<ReplacerFn> {
    const users = await this.usersService.getManyBySlackId(
      organizationToken,
      slackIds,
    );

    const referencedUsers = new Map<string, string>();
    for (const user of users) {
      referencedUsers.set(user.slackId, user.name);
    }

    return (text: string): string => {
      const explicitTagsReplaced = text.replaceAll(
        this.USER_TAG_REGEX,
        (_, slackId) => {
          return referencedUsers.get(slackId) ?? slackId;
        },
      );
      return explicitTagsReplaced.replaceAll(
        this.POSSIBLE_TAG_REGEX,
        (_, slackId, end) => {
          return `${referencedUsers.get(slackId) ?? slackId}${end}`;
        },
      );
    };
  }
}

type ReplacerFn = (text: string) => string;
