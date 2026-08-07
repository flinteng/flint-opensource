import { CommentsService } from '@backend/comments/comments.service';
import { SandboxCommentsService } from '@backend/comments/sandbox_comments.service';
import { FeedbackService } from '@backend/feedback/feedback.service';
import { SandboxFeedbackService } from '@backend/feedback/sandbox_feedback.service';
import { GoalsService } from '@backend/goals/goals.service';
import { ImpactsService } from '@backend/impacts/impacts.service';
import { SandboxImpactsService } from '@backend/impacts/sandbox_impacts.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { QuestionsService } from '@backend/questions/questions.service';
import { ReactionsService } from '@backend/reactions/reactions.service';
import { ReflectionConfigurationService } from '@backend/reflections/configuration/reflection_configuration.service';
import { ReflectionsService } from '@backend/reflections/reflections.service';
import { SandboxTasksService } from '@backend/tasks/sandbox_tasks.service';
import { TeamService } from '@backend/team/team.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable } from '@nestjs/common';
import { EventSource } from '@shared/events';
import {
  CreateGoalRequest,
  GoalToken,
  IGoal,
  UpdateGoalRequest,
} from '@shared/goals';
import { IImpact, ImpactToken } from '@shared/impacts';
import {
  IReflection,
  ReflectionToken,
  UpdateReflectionRequest,
} from '@shared/reflections';
import { TeamSource } from '@shared/teams';
import {
  FeedbackToken,
  FeedbackVisibility,
  IFeedback,
  IOrganization,
  IUser,
  OrganizationToken,
  UserToken,
} from '@shared/types';

import { RealTestComment, TestComment } from './data/comment';
import {
  RealTestQuestionResponse,
  TestFeedback,
  TestQuestionResponse,
} from './data/feedback';
import { TestGoal } from './data/goal';
import { RealTestImpact, TestImpact } from './data/impact';
import { RealTestOrganization, TestOrganization } from './data/organization';
import { RealTestReaction, TestReaction } from './data/reaction';
import {
  RealTestReflection,
  TestReflection,
  TestReflectionResponse,
} from './data/reflection';
import { RealTestUser, TestUser } from './data/user';

type Reactable =
  | TestImpact
  | TestComment
  | TestQuestionResponse
  | TestReflectionResponse;
type Commentable =
  | TestImpact
  | TestQuestionResponse
  | TestReflectionResponse
  | TestGoal;

const impactStrengthQuestionToken = 'q_impact_strength';
const impactOpportunityQuestionToken = 'q_impact_opportunity';

export interface CreateUserRequest
  extends Pick<
    IUser,
    | 'name'
    | 'email'
    | 'role'
    | 'slackImageUrl'
    | 'sendImpactFeedbackNotifications'
    | 'sendReportImpactFeedbackNotifications'
    | 'sendManagerWeeklyImpactTrackerSummary'
    | 'sendCreateImpactReminderNotifications'
  > {
  organizationToken: OrganizationToken;
}

@Injectable()
export class TestDataClient {
  constructor(
    private readonly organizationService: OrganizationsService,
    private readonly usersService: UsersService,
    private readonly teamsService: TeamService,
    private readonly sandboxImpactsService: SandboxImpactsService,
    private readonly impactsService: ImpactsService,
    private readonly feedbackService: FeedbackService,
    private readonly sandboxFeedbackService: SandboxFeedbackService,
    private readonly commentsService: CommentsService,
    private readonly sandboxCommentsService: SandboxCommentsService,
    private readonly reactionsService: ReactionsService,
    private readonly sandboxTasksService: SandboxTasksService,
    private readonly reflectionsService: ReflectionsService,
    private readonly reflectionConfigurationService: ReflectionConfigurationService,
    private readonly goalsService: GoalsService,
    private readonly questionsService: QuestionsService,
  ) {}

  async createOrganization(
    name: string,
    sandboxMode = true,
  ): Promise<TestOrganization> {
    const organization = await this.organizationService.insert({
      name,
      sandboxMode,
      activationDate: new Date(),
    });

    return new RealTestOrganization(organization.token, this);
  }

  async loadOrganization(
    organizationToken: OrganizationToken,
  ): Promise<TestOrganization> {
    const organization = await this.getOrganizationOrFail(organizationToken);
    return new RealTestOrganization(organization.token, this);
  }

  async createUser(request: CreateUserRequest): Promise<TestUser> {
    const organization = await this.getOrganizationOrFail(
      request.organizationToken,
    );

    const user = await this.usersService.insert({
      ...request,
      organizationToken: organization.token,
    });
    return new RealTestUser(user.token, this);
  }

  async loadUser(userToken: UserToken): Promise<TestUser> {
    const user = await this.getUserOrFail(userToken);
    return new RealTestUser(user.token, this);
  }

  async createAccomplishment(
    userToken: UserToken,
    attributes: Partial<IImpact>,
    collaborators: TestUser[],
    creationDate?: Date,
  ): Promise<TestImpact> {
    const date = attributes.date ?? new Date();
    const accomplishment = await this.impactsService.insert({
      userToken,
      collaboratorTokens: collaborators.map((u) => u.token),
      impactAttributes: {
        ...attributes,
        date,
      },
    });
    if (creationDate) {
      await this.sandboxImpactsService.adjustCreationDate(
        accomplishment.token,
        creationDate,
      );
    }

    return new RealTestImpact(accomplishment.token, this);
  }

  async createTeam(
    organization: TestOrganization,
    manager: TestUser,
    members: TestUser[],
  ) {
    await this.teamsService.createTeam(
      organization.token,
      manager.token,
      null,
      members.map((u) => u.token),
      {},
      TeamSource.MANUAL,
    );
  }

  async upsertAccomplishmentFeedback(
    user: TestUser,
    targetAccomplishment: TestImpact,
    creationDate: Date,
    strength?: {
      text: string;
      visibility: FeedbackVisibility;
    },
    opportunity?: {
      text: string;
      visibility: FeedbackVisibility;
    },
  ) {
    const accomplishment = await this.getAccomplishmentOrFail(
      targetAccomplishment.token,
    );

    const responses = [];
    if (strength) {
      responses.push({
        ...strength,
        questionToken: impactStrengthQuestionToken,
      });
    }
    if (opportunity) {
      responses.push({
        ...opportunity,
        questionToken: impactOpportunityQuestionToken,
      });
    }
    const loadedUser = await this.getUserOrFail(user.token);
    await this.impactsService.upsertImpactFeedback(
      accomplishment,
      responses,
      loadedUser,
    );

    const feedback = await this.impactsService.getImpactFeedbackByUser(
      targetAccomplishment.token,
      user.token,
    );
    if (!feedback) {
      throw new Error(
        `expected impact feedback to already exist: feedback on ${targetAccomplishment.token} from ${user.token}`,
      );
    }
    await this.sandboxFeedbackService.adjustCreationDate(
      feedback.token,
      creationDate,
    );
    const strengthResponse = feedback.responses.find(
      (r) => r.questionToken === impactStrengthQuestionToken,
    );
    const opportunityResponse = feedback.responses.find(
      (r) => r.questionToken === impactOpportunityQuestionToken,
    );
    return {
      strength: strength
        ? new RealTestQuestionResponse(strengthResponse.token, this)
        : null,
      opportunity: opportunity
        ? new RealTestQuestionResponse(opportunityResponse.token, this)
        : null,
    };
  }

  async addComment(
    author: TestUser,
    entity: Commentable,
    text: string,
    creationDate?: Date,
  ): Promise<TestComment> {
    const user = await this.getUserOrFail(author.token);
    const comment = await this.commentsService.add(user, text, entity.token);

    if (creationDate) {
      await this.sandboxCommentsService.adjustCreationDate(
        comment.token,
        creationDate,
      );
    }
    return new RealTestComment(comment.token, this);
  }

  async getComments(entity: Commentable): Promise<TestComment[]> {
    const comments = await this.commentsService.findByEntity(entity.token);

    return comments.map((c) => new RealTestComment(c.token, this));
  }

  async addReaction(user: TestUser, entity: Reactable, reaction: string) {
    const existingReactions = await this.reactionsService.getReactions(
      entity.token,
    );

    await this.reactionsService.setReactions(entity.token, user.token, [
      ...existingReactions.map((r) => r.emoji),
      reaction,
    ]);
  }

  async getReactions(entity: Reactable): Promise<TestReaction[]> {
    const reactions = await this.reactionsService.getReactions(entity.token);
    return reactions.map(
      (r) =>
        new RealTestReaction(
          r.id,
          r.emoji,
          new RealTestUser(r.userToken, this),
        ),
    );
  }

  async getFeedbackResponses(
    target: TestFeedback,
  ): Promise<TestQuestionResponse[]> {
    const feedback = await this.getFeedbackOrFail(target.token);
    return feedback.responses.map(
      (r) => new RealTestQuestionResponse(r.token, this),
    );
  }

  async triggerReflection(manager: TestUser, startDate: Date, endDate: Date) {
    await this.reflectionConfigurationService.sendReflectionNow(
      manager.token,
      startDate,
      endDate,
    );
  }

  async getReflection(
    self: TestUser,
    target: TestReflection,
  ): Promise<TestReflection> {
    const selfUser = await this.getUserOrFail(self.token);
    const reflection = await this.getReflectionOrFail(selfUser, target.token);
    return this.toTestReflection(reflection);
  }

  async listReflections(
    self: TestUser,
    target?: TestUser,
  ): Promise<TestReflection[]> {
    const selfUser = await this.getUserOrFail(self.token);
    const targetUser = target ? target.token : selfUser.token;
    const reflections = await this.reflectionsService.receivedReflections(
      selfUser,
      targetUser,
    );
    return reflections.map((r) => this.toTestReflection(r));
  }

  async updateReflection(
    self: TestUser,
    reflection: TestReflection,
    request: UpdateReflectionRequest,
  ): Promise<TestReflection> {
    await this.questionsService.injectQuestions(request.responses);
    const selfUser = await this.getUserOrFail(self.token);
    await this.reflectionsService.update(
      selfUser,
      reflection.token,
      request,
      EventSource.WEB,
    );
    const updatedReflection = await this.getReflectionOrFail(
      selfUser,
      reflection.token,
    );
    return this.toTestReflection(updatedReflection);
  }

  async createGoal(
    authorToken: UserToken,
    request: CreateGoalRequest,
  ): Promise<IGoal> {
    const selfUser = await this.getUserOrFail(authorToken);
    return await this.goalsService.createGoal(selfUser, request);
  }

  async updateGoal(
    currentUserToken: UserToken,
    goalToken: GoalToken,
    request: UpdateGoalRequest,
  ): Promise<IGoal> {
    return await this.goalsService.updateGoal(
      currentUserToken,
      goalToken,
      request,
    );
  }

  private async getReflectionOrFail(
    currentUser: IUser,
    reflectionToken: ReflectionToken,
  ): Promise<IReflection> {
    const response = await this.reflectionsService.find(
      currentUser,
      reflectionToken,
    );
    if (!response) {
      throw new Error('reflection not found');
    }
    return response.reflection;
  }

  private async getAccomplishmentOrFail(
    impactToken: ImpactToken,
  ): Promise<IImpact> {
    const accomplishment = await this.impactsService.getByToken(impactToken);
    if (!accomplishment) {
      throw new Error('accomplishment not found');
    }
    return accomplishment;
  }

  private async getUserOrFail(userToken: UserToken): Promise<IUser> {
    const user = await this.usersService.getByToken(userToken);
    if (!user) {
      throw new Error('user not found');
    }
    return user;
  }

  private async getOrganizationOrFail(
    organizationToken: OrganizationToken,
  ): Promise<IOrganization> {
    const organization = await this.organizationService.getByToken(
      organizationToken,
    );
    if (!organization) {
      throw new Error('organization not found');
    }
    return organization;
  }

  private async getFeedbackOrFail(
    feedbackToken: FeedbackToken,
  ): Promise<IFeedback> {
    const feedback = await this.feedbackService.find({ token: feedbackToken });
    if (!feedback?.responses) {
      throw new Error('feedback not found');
    }
    return feedback;
  }

  private toTestReflection(reflection: IReflection): TestReflection {
    return new RealTestReflection(reflection.token, reflection.responses, this);
  }
}
