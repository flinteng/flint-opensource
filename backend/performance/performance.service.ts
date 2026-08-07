import { ImpactsService } from '@backend/impacts/impacts.service';
import { ChatCompletionService } from '@backend/openai/chat_completion.service';
import { TeamService } from '@backend/team/team.service';
import { UsersService } from '@backend/users/users.service';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ChatCompletionType, IChatCompletion } from '@shared/completions';
import { IImpact } from '@shared/impacts';
import {
  ICreatePerformanceSummary,
  ICreatePerformanceSummaryResponse,
  PerformanceSummaryToken,
} from '@shared/performance';
import {
  FLINT_INTERNAL_USER_ROLES,
  IOrganizationMember,
  OrganizationToken,
  UserRole,
  UserToken,
} from '@shared/types';
import { filter, uniq } from 'lodash';
import { ChatCompletionMessageParam } from 'openai/resources';
import {
  Between,
  DataSource,
  Equal,
  FindManyOptions,
  FindOneOptions,
  FindOptionsWhere,
  In,
  IsNull,
  Repository,
} from 'typeorm';

import {
  PerformanceSummary,
  PerformanceSummaryResponse,
} from './performance_summary.entity';

@Injectable()
export class PerformanceService {
  constructor(
    @InjectRepository(PerformanceSummary)
    private readonly summaries: Repository<PerformanceSummary>,
    private readonly chatCompletionService: ChatCompletionService,
    private readonly usersService: UsersService,
    private readonly impactsService: ImpactsService,
    private readonly teamService: TeamService,
    private readonly dataSource: DataSource,
  ) {}

  async createPerformanceSummary(
    summaryAttrs: ICreatePerformanceSummary,
    responsesAttrs: Array<Partial<ICreatePerformanceSummaryResponse>>,
    isHidden = false,
  ) {
    const user = await this.usersService.getByToken(summaryAttrs.userToken);
    if (!user) {
      throw new BadRequestException();
    }

    return await this.dataSource.transaction(async (entityManager) => {
      const summariesRepository =
        entityManager.getRepository(PerformanceSummary);
      const responsesRepository = entityManager.getRepository(
        PerformanceSummaryResponse,
      );
      const summaryToken = PerformanceSummary.generateToken();
      await summariesRepository.insert({
        name: summaryAttrs.name,
        startDate: summaryAttrs.startDate,
        endDate: summaryAttrs.endDate,
        entriesJson: summaryAttrs.entriesJson,
        hiddenDate: isHidden ? new Date() : null,
        user,
        token: summaryToken,
        organizationToken: user.organizationToken,
      });
      const summary = await summariesRepository.findOne({
        where: {
          token: Equal(summaryToken),
        },
      });
      for (const responseAttrs of responsesAttrs) {
        const completion = await this.chatCompletionService.get(
          responseAttrs.completionToken,
          summaryAttrs.userToken,
        );
        await responsesRepository.insert({
          prompt: responseAttrs.prompt,
          questionToken: responseAttrs.questionToken,
          response: responseAttrs.response,
          token: PerformanceSummaryResponse.generateToken(),
          summary,
          completion,
          organizationToken: user.organizationToken,
        });
      }

      return summary;
    });
  }

  async hideSummary(
    currentUser: IOrganizationMember,
    token: PerformanceSummaryToken,
  ) {
    await this.summaries.update(
      { token: Equal(token) },
      {
        hiddenDate: new Date(),
        hiddenBy: currentUser.token,
      },
    );
  }

  async revealSummary(token: PerformanceSummaryToken) {
    await this.summaries.update(
      { token: Equal(token) },
      {
        hiddenDate: null,
        hiddenBy: null,
      },
    );
  }

  async findSummaries(
    currentUser: IOrganizationMember,
    organizationToken: OrganizationToken,
  ) {
    let where: FindOptionsWhere<PerformanceSummary>;
    if (FLINT_INTERNAL_USER_ROLES.includes(currentUser.role)) {
      where = { organizationToken: Equal(organizationToken) };
    } else if (currentUser.role === UserRole.HR_ADMIN) {
      where = {
        organizationToken: Equal(currentUser.organizationToken),
        hiddenDate: IsNull(),
      };
    } else {
      const teams = await this.teamService.getTeamsManagedBy(
        currentUser.token,
        currentUser.organizationToken,
      );
      if (teams.length > 0) {
        const viewableUserTokens = uniq(
          teams.flatMap((team) =>
            filter([
              team.manager?.token,
              ...team.members.map((member) => member.token),
            ]),
          ),
        );
        where = {
          organizationToken: Equal(currentUser.organizationToken),
          user: {
            token: In(viewableUserTokens),
          },
          hiddenDate: IsNull(),
        };
      } else {
        where = { user: { token: Equal(currentUser.token) } };
      }
    }

    return await this.summaries.find({
      where,
      order: {
        createdDate: 'DESC',
      },
      relations: {
        user: true,
      },
    });
  }

  async getJournalEntries(
    userToken: UserToken,
    startDate: string,
    endDate: string,
  ): Promise<IImpact[]> {
    const entries = await this.impactsService.find({
      where: {
        userToken: Equal(userToken),
        date: Between(
          new Date(`${startDate}T00:00:00.000Z`),
          new Date(`${endDate}T23:59:59.999Z`),
        ),
      },
      order: {
        date: 'ASC',
      },
    });
    return entries;
  }

  async generatePerformanceSummary(
    userToken: UserToken,
    prompt: string,
    entriesJson: string,
  ): Promise<IChatCompletion> {
    const user = await this.usersService.getByToken(userToken);
    const messages: ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: prompt,
      },
      {
        role: 'user',
        content: entriesJson,
      },
    ];
    const completion = await this.chatCompletionService.runImmediately(
      {
        userToken,
        organizationToken: user.organizationToken,
        type: ChatCompletionType.PERFORMANCE_SUMMARY_RESPONSE,
      },
      messages,
      entriesJson,
      'gpt-4o',
    );
    return completion;
  }

  find(options: FindManyOptions<PerformanceSummary>) {
    return this.summaries.find(options);
  }

  findOne(options: FindOneOptions<PerformanceSummary>) {
    return this.summaries.findOne(options);
  }
}
