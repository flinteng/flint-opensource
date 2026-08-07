import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { DeactivationService } from '@backend/deactivation/deactivation.service';
import { FeaturesService } from '@backend/features/features.service';
import { GroupsService } from '@backend/groups/groups.service';
import { UpdateAlignmentIndicatorScheduler } from '@backend/job_queues/UpdateAlignmentIndicatorScheduler';
import { OneOnOnesService } from '@backend/one-on-one/one-on-ones.service';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { UserNotificationsService } from '@backend/user-notifications/user-notifications.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Feature } from '@shared/features';
import { NotificationType } from '@shared/notitifications';
import { ScheduleType } from '@shared/one-on-one';
import { IUser, OrganizationToken, UserToken } from '@shared/types';
import { hasManager, primaryManagerTokenOf } from '@shared/users';
import { DataSource, Equal, In, Repository } from 'typeorm';

import { AlignmentConfiguration } from './alignment_configuration.entity';
import { AlignmentEnrollment } from './alignment_enrollment.entity';
import { AlignmentIndicator } from './alignment_indicator.entity';
import { HistoricalAlignmentIndicator } from './historical_alignment_indicator.entity';
import {
  renderEnrolledManagerOnboardingNotification,
  renderManagerOnboardingNotification,
  renderOnboardingNotification,
} from './notifications';

const DEFAULT_RELATIONS = ['user'];
@Injectable()
export class AlignmentEnrollmentService {
  private readonly logger = new Logger(AlignmentEnrollmentService.name);

  constructor(
    @InjectRepository(AlignmentConfiguration)
    private readonly alignmentConfiguration: Repository<AlignmentConfiguration>,
    @InjectRepository(AlignmentEnrollment)
    private readonly repository: Repository<AlignmentEnrollment>,
    private readonly groupsService: GroupsService,
    private readonly updateAlignmentIndicatorScheduler: UpdateAlignmentIndicatorScheduler,
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly featuresService: FeaturesService,
    private readonly oneOnOnesService: OneOnOnesService,
    private readonly userNotificationsService: UserNotificationsService,
    private readonly organizationsService: OrganizationsService,
    private readonly deactivationService: DeactivationService,
  ) {}

  onModuleInit() {
    this.deactivationService.addDeactivator(
      async (userToken, organizationToken, entityManager) => {
        this.logger.log(
          `Removing user ${userToken} from alignment indicator enrollment`,
        );
        const enrollmentRepository = await entityManager.getRepository(
          AlignmentEnrollment,
        );
        await enrollmentRepository.softDelete({
          userToken: Equal(userToken),
          organizationToken: Equal(organizationToken),
        });
      },
    );
  }

  async getEnrolledUsers(organizationToken: OrganizationToken) {
    const enrollments = await this.repository.find({
      where: { organizationToken },
      relations: DEFAULT_RELATIONS,
    });
    return enrollments.map((enrollment) => enrollment.user);
  }

  /**
   * Whether or not the current user is enrolled,
   * or anyone in their suborg is enrolled.
   * Always `false` if `Feature.ENABLE_ALIGNMENT_INDICATORS` is false.
   */
  async alignmentEnabled(currentUser: ICustomerUserSnapshot): Promise<boolean> {
    const isFeatureEnabled = await this.featuresService.booleanValue(
      Feature.ENABLE_ALIGNMENT_INDICATORS,
      currentUser.organizationToken,
    );

    if (!isFeatureEnabled) {
      return false;
    }

    const isEnrolled = await this.isEnrolled(
      currentUser.organizationToken,
      currentUser.token,
    );
    if (isEnrolled) {
      return true;
    }

    const members = await this.usersService.getSubOrganizationMembers(
      currentUser.token,
      currentUser.organizationToken,
    );
    const enrollments = await this.areUsersEnrolled(
      currentUser.organizationToken,
      members.map((u) => u.token),
    );
    return Object.values(enrollments).some((isEnrolled) => isEnrolled);
  }

  async isEnrolled(
    organizationToken: OrganizationToken,
    userToken: UserToken,
  ): Promise<boolean> {
    return await this.repository.exist({
      where: {
        organizationToken,
        userToken,
      },
    });
  }

  async areUsersEnrolled(
    organizationToken: OrganizationToken,
    userTokens: UserToken[],
  ): Promise<Record<UserToken, boolean>> {
    if (userTokens.length === 0) {
      return {};
    }

    const membership: Record<UserToken, boolean> = {};
    for (const userToken of userTokens) {
      membership[userToken] = false;
    }

    const enrollments = await this.repository.findBy({
      organizationToken,
      userToken: In(userTokens),
    });

    for (const enrollment of enrollments) {
      membership[enrollment.userToken] = true;
    }

    return membership;
  }

  async enrollUsers(
    organizationToken: OrganizationToken,
    userToken: UserToken,
    includeTeam: boolean,
  ) {
    let newlyEnrolledUsers: IUser[] = [];
    const alignmentConfiguration = await this.getOrCreateConfiguration(
      organizationToken,
    );
    if (includeTeam) {
      newlyEnrolledUsers = await this.groupsService.addTeam(
        alignmentConfiguration.groupToken,
        userToken,
      );
    } else {
      const newlyAddedUser = await this.groupsService.addUser(
        alignmentConfiguration.groupToken,
        userToken,
      );
      if (newlyAddedUser) {
        newlyEnrolledUsers = [newlyAddedUser];
      }
    }

    const enrollments: AlignmentEnrollment[] = newlyEnrolledUsers.map((user) =>
      this.repository.create({
        token: AlignmentEnrollment.generateToken(),
        organizationToken: user.organizationToken,
        configuration: alignmentConfiguration,
        user,
        enrolledAt: new Date(),
        isWelcomeSent: false,
      }),
    );
    await this.repository.save(enrollments);

    for (const user of newlyEnrolledUsers) {
      await this.updateAlignmentIndicatorScheduler.addJob({
        userToken: user.token,
        organizationToken: user.organizationToken,
      });
    }
  }

  async deleteUserEnrollment(
    organizationToken: OrganizationToken,
    userToken: UserToken,
  ) {
    const alignmentConfiguration = await this.getOrCreateConfiguration(
      organizationToken,
    );
    await this.dataSource.transaction(async (em) => {
      const repository = em.getRepository(AlignmentIndicator);
      const enrollmentRepository = em.getRepository(AlignmentEnrollment);
      const historicalRepository = em.getRepository(
        HistoricalAlignmentIndicator,
      );

      const indicators = await repository.findBy({
        organizationToken,
        userToken,
      });

      for (const indicator of indicators) {
        await historicalRepository.save({
          ...indicator,
          token: HistoricalAlignmentIndicator.generateToken(),
          alignmentIndicatorToken: indicator.token,
        });
      }
      await repository.softRemove(indicators);

      await this.groupsService.deleteUser(
        alignmentConfiguration.groupToken,
        userToken,
        em,
      );
      await enrollmentRepository.softDelete({
        organizationToken,
        userToken,
      });
    });
  }

  async getEnrollmentDate(
    userToken: UserToken,
    organizationToken: OrganizationToken,
  ) {
    const enrollment = await this.repository.findOne({
      where: {
        userToken,
        organizationToken,
      },
    });
    return enrollment.enrolledAt;
  }

  async onboardNewUsers(organizationToken: OrganizationToken) {
    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );

    const enrollments = await this.repository.find({
      where: { organizationToken, isWelcomeSent: false },
      relations: DEFAULT_RELATIONS,
    });

    const enrolledUserTokens = new Set<UserToken>();
    const enrolledReportsByManager = new Map<UserToken, UserToken[]>();
    const managerTokens = new Set<UserToken>();
    for (const enrollment of enrollments) {
      enrolledUserTokens.add(enrollment.userToken);

      if (hasManager(enrollment.user)) {
        const managerToken = primaryManagerTokenOf(enrollment.user);
        managerTokens.add(managerToken);
        if (!enrolledReportsByManager.has(managerToken)) {
          enrolledReportsByManager.set(managerToken, []);
        }
        enrolledReportsByManager.get(managerToken).push(enrollment.userToken);
      }
    }

    const unenrolledManagers = await this.usersService.getOrganizationUsers(
      [...managerTokens].filter(
        (managerToken) => !enrolledUserTokens.has(managerToken),
      ),
      organizationToken,
    );

    const users: IUser[] = [
      ...enrollments.map((e) => e.user),
      ...unenrolledManagers,
    ];

    for (const user of users) {
      const userToken = user.token;

      const isManager = managerTokens.has(userToken);

      if (isManager) {
        const isEnrolled = enrolledUserTokens.has(user.token);
        const allOneOnOnesScheduled = await this.allOneOnOnesScheduled(
          user,
          enrolledReportsByManager.get(userToken),
          isEnrolled /* includeManager */,
        );

        const notification = isEnrolled
          ? renderEnrolledManagerOnboardingNotification(
              organization.name,
              allOneOnOnesScheduled,
            )
          : renderManagerOnboardingNotification(
              organization.name,
              allOneOnOnesScheduled,
            );

        await this.userNotificationsService.send({
          ...notification,
          type: isEnrolled
            ? NotificationType.ALIGNMENT_ENROLLED_MANAGER_INTRO
            : NotificationType.ALIGNMENT_MANAGER_INTRO,
          recipient: user,
        });
      } else {
        const relationship = hasManager(user)
          ? await this.oneOnOnesService.getOrCreateRelationship(
              primaryManagerTokenOf(user),
              userToken,
              organizationToken,
            )
          : null;
        const oneOnOneScheduled = hasManager(user)
          ? relationship.schedule !== ScheduleType.AD_HOC
          : true;

        await this.userNotificationsService.send({
          ...renderOnboardingNotification(
            organization.name,
            oneOnOneScheduled,
            user.token,
            primaryManagerTokenOf(user),
          ),
          type: NotificationType.ALIGNMENT_REPORT_INTRO,
          recipient: user,
        });
      }
    }

    for (const enrollment of enrollments) {
      enrollment.isWelcomeSent = true;
    }
    await this.repository.save(enrollments);
  }

  private async getOrCreateConfiguration(organizationToken: OrganizationToken) {
    let alignmentConfiguration = await this.alignmentConfiguration.findOne({
      where: { organizationToken },
    });
    if (!alignmentConfiguration) {
      alignmentConfiguration = await this.createConfiguration(
        organizationToken,
      );
    }

    return alignmentConfiguration;
  }

  private async createConfiguration(organizationToken: OrganizationToken) {
    const group = await this.groupsService.create(organizationToken);
    const token = AlignmentConfiguration.generateToken();
    await this.alignmentConfiguration.insert({
      token,
      organizationToken,
      groupToken: group.token,
    });
    return await this.alignmentConfiguration.findOne({ where: { token } });
  }

  private async allOneOnOnesScheduled(
    manager: IUser,
    reportTokens: UserToken[],
    includeManager: boolean,
  ): Promise<boolean> {
    const relationships = await this.oneOnOnesService.findRelationships(
      manager.token,
    );
    const reports = new Set(reportTokens);
    for (const relationship of relationships) {
      const otherUserToken =
        relationship.counterpartUserToken === manager.token
          ? relationship.ownerUserToken
          : relationship.counterpartUserToken;
      if (
        reports.has(otherUserToken) &&
        relationship.schedule === ScheduleType.AD_HOC
      ) {
        return false;
      }
    }

    if (!includeManager) {
      return true;
    }

    if (!hasManager(manager)) {
      return true;
    }
    const relationship = await this.oneOnOnesService.getOrCreateRelationship(
      primaryManagerTokenOf(manager),
      manager.token,
      manager.organizationToken,
    );

    return relationship.schedule !== ScheduleType.AD_HOC;
  }
}
