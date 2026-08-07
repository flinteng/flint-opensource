import { theFuture } from '@backend/common/theFuture';
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { internalMetaLinks } from '@backend/slack/internalMetaLinks';
import { SlackNotificationsService } from '@backend/slack/notifications/slack_notifications.service';
import { TeamService } from '@backend/team/team.service';
import { User } from '@backend/users/user.entity';
import { UsersService } from '@backend/users/users.service';
import {
  IWorkdayFetchResult,
  WorkdayService,
} from '@backend/workday/workday.service';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { TeamSource } from '@shared/teams';
import {
  IUser,
  OrganizationToken,
  UserRole,
  UserSource,
  UserToken,
} from '@shared/types';
import {
  WorkdayFakePayloadToken,
  WorkdayReportRow,
  WorkdayUserId,
} from '@shared/workday';
import { Member } from '@slack/web-api/dist/response/UsersListResponse';
import { IsNull, Not } from 'typeorm';

import { SlackFetcher } from './slack_fetcher';

@Injectable()
export class UserSyncingService {
  private readonly logger = new Logger(UserSyncingService.name);
  constructor(
    private readonly usersService: UsersService,
    private readonly organizationsService: OrganizationsService,
    private readonly teamService: TeamService,
    private readonly workdayService: WorkdayService,
    private readonly slackFetcher: SlackFetcher,
    private readonly slackNotificationService: SlackNotificationsService,
  ) {}

  async synchronizeOrganizations() {
    const { results: organizations } =
      await this.organizationsService.findWhere(0, 300, {
        activationDate: Not(IsNull()),
      });
    for (const organization of organizations) {
      this.logger.log(`Synchronizing slack users for ${organization.token}...`);
      try {
        await this.synchronizeUsers(organization.token);
      } catch (error) {
        await this.slackNotificationService.sendInternalNotification(
          `🚨 Skipping sync of ${organization.token} due to error`,
        );
        this.logger.error(
          `Skipping sync of ${organization.token} due to error ${error}`,
        );
      }
      await theFuture(1000 * 10); // 10 second wait to throttle sync
    }
  }

  async synchronizeUsers(organizationToken: OrganizationToken) {
    this.logger.log(`Synchronizing users for ${organizationToken}...`);
    const usersToUpdate: User[] = [];
    const usersToInsert: User[] = [];

    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );
    const emailWhitelistRegexes = organization.emailWhitelist?.map(
      (regexString) => new RegExp(regexString),
    );

    const isFirstSync = await this.isFirstSync(organizationToken);

    let totalProcessed = 0;
    const handleMember = async (slackMember: Member) => {
      totalProcessed += 1;
      if (!slackMember.id) {
        this.logger.log(`Skipping sync for slack member missing id.`);
        return;
      }
      const existingUser = await this.findUserBySlackMember(
        organization.token,
        slackMember,
      );
      if (existingUser) {
        if (existingUser.organizationToken !== organizationToken) {
          this.logger.log(
            `Skipping sync to user (${existingUser.email}) from a different organization (${existingUser.organizationToken}) `,
          );
          return;
        }

        this.logger.log(`Updating user ${existingUser.token}...`);
        if (!existingUser.slackId) {
          existingUser.slackId = slackMember.id;
        }
        // only update name if existing user source is slack
        if (existingUser.source === UserSource.SLACK) {
          existingUser.name = slackMember.profile.real_name;
        }
        if (
          slackMember.profile.email?.toLowerCase() !==
            existingUser.email?.toLowerCase() &&
          slackMember.profile?.email?.toLowerCase() !==
            existingUser.googleEmail?.toLowerCase()
        ) {
          await this.slackNotificationService.sendInternalNotification(
            `🚨 Slack email (${slackMember.profile.email}) does not match user email: ${existingUser.token} - ${existingUser.organizationToken}`,
          );
        }
        existingUser.slackImageUrl = slackMember.profile.image_192;
        existingUser.organizationToken = organizationToken;
        existingUser.slackUser = JSON.stringify(slackMember);
        const existingRole = existingUser.role;
        existingUser.role = decideRoleForExistingUser(
          existingUser,
          slackMember,
        );
        if (
          existingRole === UserRole.INVITED &&
          existingUser.role !== existingRole
        ) {
          await this.slackNotificationService.sendInternalNotification(
            `🙆 Invited user updated during Slack sync to ${
              existingUser.role
            }: [${internalMetaLinks({
              user: existingUser,
              organization,
            })},${existingUser.email}]`,
          );
        }

        usersToUpdate.push(existingUser);
      } else {
        this.logger.log(`Creating user with slack id ${slackMember?.id}...`);
        const user = new User();
        user.token = User.generateToken();
        user.name = slackMember.profile.real_name;
        user.email = slackMember.profile.email;
        user.role = decideRoleForNewUser(emailWhitelistRegexes, slackMember);
        user.slackId = slackMember.id;
        user.slackImageUrl = slackMember.profile.image_192;
        user.organizationToken = organizationToken;
        user.source = UserSource.SLACK;
        user.slackUser = JSON.stringify(slackMember);
        usersToInsert.push(user);
        if (!isFirstSync && user.role === UserRole.EMPLOYEE) {
          await this.slackNotificationService.sendInternalNotification(
            `🙆 New active user created from Slack sync: [${internalMetaLinks({
              user,
              organization,
            })},${user.email}]`,
          );
        }
      }
    };
    await this.slackFetcher.processMembers(organizationToken, handleMember);
    this.logger.log(
      `Synced ${totalProcessed} slack members for ${organizationToken}`,
    );

    await this.usersService.saveAll([...usersToUpdate, ...usersToInsert]);
  }

  /**
   * Returns true if there is no user within the organization
   * that has a slackId.
   */
  private async isFirstSync(
    organizationToken: OrganizationToken,
  ): Promise<boolean> {
    const syncedUser = await this.usersService.findOne({
      where: {
        organizationToken,
        slackId: Not(IsNull()),
      },
    });
    return !syncedUser;
  }

  private async findUserBySlackMember(
    organizationToken: OrganizationToken,
    slackMember: Member,
  ): Promise<User | null> {
    const existingSlackUser = await this.usersService.getBySlackId(
      organizationToken,
      slackMember.id,
    );
    if (existingSlackUser) {
      return existingSlackUser;
    }
    const email = slackMember.profile.email;
    if (!email) {
      return null;
    }
    // Try finding a user that was manually
    // created (i.e has no slackId).
    return await this.usersService.getUnlinkedUser(organizationToken, email);
  }

  async synchronizedUsersWithWorkday(
    organizationToken: OrganizationToken,
    fakePayloadToken: WorkdayFakePayloadToken,
  ) {
    const workdayReportRows = await this.workdayService.fetch(fakePayloadToken);
    if (!workdayReportRows) {
      throw new NotFoundException();
    }

    const validationResult = validate(workdayReportRows);
    await this.announceValidationResult(validationResult);

    const fetchResult = toFetchResult(validationResult.valid);
    const { users: workdayUsers } = fetchResult;

    const slackMembers = await this.slackFetcher.getSlackMembers(
      organizationToken,
    );
    if (!slackMembers) {
      return;
    }
    const userByWorkdayId = new Map<WorkdayUserId, UserToken>();
    const usersToUpdate: User[] = [];
    const usersToInsert: User[] = [];

    this.logger.log(
      `Syncing ${slackMembers.length} members from slack and ${workdayUsers.size} workday users for ${organizationToken}`,
    );
    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );
    const emailWhitelistRegexes = organization.emailWhitelist?.map(
      (regexString) => new RegExp(regexString),
    );
    const usersToSync = this.group(slackMembers, workdayUsers.values());
    const inactiveUserEmails = new Set<string>();
    for (const [email, { slack, workday }] of usersToSync) {
      const existingUser = await this.usersService.getByEmail(email);

      const missingInfo = !slack || !workday;
      if (missingInfo) {
        if (existingUser) {
          this.logger.log(
            `Deactivating user ${existingUser.token} due to missing info [workday=${workday?.user_id}][slack=${slack?.id}]`,
          );
          existingUser.role = UserRole.INACTIVE;
          usersToUpdate.push(existingUser);
          inactiveUserEmails.add(existingUser.email);
        } else {
          this.logger.log(
            `Skipping creation of user due to missing info [workday=${workday?.user_id}][slack=${slack?.id}]`,
          );
        }
        continue;
      }

      if (existingUser) {
        userByWorkdayId.set(workday.user_id, existingUser.token);
        if (existingUser.organizationToken !== organizationToken) {
          this.logger.log(
            `Skipping sync to user (${existingUser.email}) from a different organization (${existingUser.organizationToken}) `,
          );
          continue;
        }
        this.logger.log(`Updating user ${existingUser.token}...`);
        // only update name if existing user source is slack
        existingUser.name = decideName(workday, slack, existingUser);
        existingUser.slackId = slack.id;
        existingUser.slackImageUrl = slack.profile.image_192;
        existingUser.organizationToken = organizationToken;
        existingUser.slackUser = JSON.stringify(slack);
        if (!workday.active) {
          existingUser.role = UserRole.INACTIVE;
          inactiveUserEmails.add(existingUser.email);
        }
        usersToUpdate.push(existingUser);
      } else {
        const token = User.generateToken();
        userByWorkdayId.set(workday.user_id, token);
        this.logger.log(`Creating user with slack id ${slack?.id}...`);
        const user = new User();
        const matchesEmailWhitelist = emailWhitelistRegexes
          ? emailWhitelistRegexes.some((regex) =>
              regex.test(slack.profile.email),
            )
          : true;
        user.token = token;
        user.name = decideNameFromSources(workday, slack);
        user.email = slack.profile.email;
        user.role =
          matchesEmailWhitelist &&
          shouldNewMemberBeActive(slack) &&
          workday.active
            ? UserRole.EMPLOYEE
            : UserRole.INACTIVE;
        user.slackId = slack.id;
        user.slackImageUrl = slack.profile.image_192;
        user.organizationToken = organizationToken;
        user.source = UserSource.SLACK;
        user.slackUser = JSON.stringify(slack);
        usersToInsert.push(user);
        if (user.role === UserRole.INACTIVE) {
          inactiveUserEmails.add(user.email);
        }
      }
    }

    await this.usersService.saveAll([...usersToUpdate, ...usersToInsert]);
    await this.syncTeams(
      organizationToken,
      fetchResult,
      userByWorkdayId,
      inactiveUserEmails,
    );
  }

  private async announceValidationResult({
    total,
    missingUserIds,
    duplicateUserIds,
    missingEmailAddress,
    duplicateEmailAddress,
    invalidSuperRef,
    missingActiveFlag,
    valid,
  }: ValidationResult) {
    const errors = [];
    if (missingUserIds.length > 0) {
      const emails = missingUserIds
        .slice(0, 10)
        .map((row) => row.email)
        .join(', ');
      errors.push(
        `Missing User IDs: ${missingUserIds.length}\nSample: ${emails}`,
      );
    }

    if (duplicateUserIds.length > 0) {
      const ids = sampleWorkdayIds(duplicateUserIds);
      errors.push(
        `Duplicate User IDs: ${duplicateUserIds.length}\nSample: ${ids}`,
      );
    }
    if (missingEmailAddress.length > 0) {
      const ids = sampleWorkdayIds(missingEmailAddress);
      errors.push(
        `Missing Email Addresses: ${missingEmailAddress.length}\nSample: ${ids}`,
      );
    }
    if (duplicateEmailAddress.length > 0) {
      const ids = sampleWorkdayIds(duplicateEmailAddress);
      errors.push(
        `Duplicate Email Addresses: ${duplicateEmailAddress.length}\nSample: ${ids}`,
      );
    }
    if (invalidSuperRef.length > 0) {
      const ids = sampleWorkdayIds(invalidSuperRef);
      errors.push(
        `Invalid super_ref (manager): ${invalidSuperRef.length}\nSample: ${ids}`,
      );
    }
    if (missingActiveFlag.length > 0) {
      const ids = sampleWorkdayIds(missingActiveFlag);
      errors.push(
        `Missing Active Flag: ${missingActiveFlag.length}\nSample: ${ids}`,
      );
    }

    const validationStatsMessage =
      errors.length > 0
        ? `🚨 Invalid data detected 🚨\n${errors.join('\n\n')}`
        : '✅ All data valid';
    await this.slackNotificationService.sendInternalNotification(
      `Preparing to sync ${valid.length}/${total} workday rows\n${validationStatsMessage}`,
    );
  }

  private async syncTeams(
    organizationToken: OrganizationToken,
    { teams, users: workdayUsers }: IWorkdayFetchResult,
    userByWorkdayId: Map<WorkdayUserId, UserToken>,
    inactiveUserEmails: Set<string>,
  ) {
    const existingManagerTokens: UserToken[] = [];
    for (const [managerId, reportIds] of teams) {
      const managerToken = userByWorkdayId.get(managerId);
      if (!managerToken) {
        this.logger.log(
          `Could not find Flint user for manager ${managerId}, skipping creating team`,
        );
        continue;
      }
      const managerWorkdayRow = workdayUsers.get(managerId);
      const isInactive = inactiveUserEmails.has(managerWorkdayRow.email);
      if (isInactive) {
        this.logger.log(
          `Skipping creating team for inactive manager ${managerId}`,
        );
        continue;
      }
      existingManagerTokens.push(managerToken);
      const reportTokens = reportIds
        .filter((reportId) => {
          const workdayRow = workdayUsers.get(reportId);
          return !inactiveUserEmails.has(workdayRow.email);
        })
        .map((reportId) => userByWorkdayId.get(reportId))
        .filter((userToken) => !!userToken);

      const existingTeam = await this.teamService.getTeamByManager(
        managerToken,
      );
      if (existingTeam) {
        await this.teamService.updateTeam(
          existingTeam.token,
          managerToken,
          null,
          reportTokens,
          {},
          null,
          organizationToken,
          TeamSource.WORKDAY,
        );
      } else {
        await this.teamService.createTeam(
          organizationToken,
          managerToken,
          null,
          reportTokens,
          {},
          TeamSource.WORKDAY,
        );
      }
    }
    const staleManagedTeams = await this.teamService.getManagedTeams(
      TeamSource.WORKDAY,
      organizationToken,
      existingManagerTokens /* excludeManagerTokens */,
    );
    for (const team of staleManagedTeams) {
      await this.teamService.deleteTeam(team.token, team.organizationToken);
    }
  }

  private group(
    slackUsers: Member[],
    workdayUsers: Iterable<WorkdayReportRow>,
  ): Map<string, UserInfo> {
    const usersByEmail = new Map<string, UserInfo>();
    for (const slackUser of slackUsers) {
      usersByEmail.set(slackUser.profile.email, { slack: slackUser });
    }
    for (const workdayUser of workdayUsers) {
      if (usersByEmail.has(workdayUser.email)) {
        usersByEmail.get(workdayUser.email).workday = workdayUser;
      } else {
        usersByEmail.set(workdayUser.email, { workday: workdayUser });
      }
    }
    return usersByEmail;
  }
}

function decideRoleForExistingUser(
  existingUser: IUser,
  slackMember: Member,
): UserRole {
  if (!slackMember.is_invited_user && existingUser.role === UserRole.INVITED) {
    return UserRole.EMPLOYEE;
  }
  return existingUser.role;
}

function decideRoleForNewUser(
  emailWhitelistRegexes: RegExp[],
  slackMember: Member,
): UserRole {
  if (slackMember.is_restricted) {
    return UserRole.INACTIVE;
  }

  const matchesEmailWhitelist =
    emailWhitelistRegexes && emailWhitelistRegexes.length > 0
      ? emailWhitelistRegexes.some((regex) =>
          regex.test(slackMember.profile.email),
        )
      : true;
  if (!matchesEmailWhitelist) {
    return UserRole.INACTIVE;
  }

  return slackMember.is_invited_user ? UserRole.INVITED : UserRole.EMPLOYEE;
}

function decideName(
  workday: WorkdayReportRow,
  slack: Member,
  existingUser?: IUser,
) {
  if (existingUser) {
    if (existingUser.source === UserSource.SLACK) {
      return decideNameFromSources(workday, slack);
    }
    return existingUser.name;
  }
  return decideNameFromSources(workday, slack);
}

function decideNameFromSources(
  workday: WorkdayReportRow,
  slack: Member,
): string {
  if (workday.first_name.trim() && workday.last_name?.trim()) {
    const firstName = workday.first_name.trim();
    const lastName = workday.last_name?.trim();
    return lastName ? `${firstName} ${lastName}` : firstName;
  }
  return slack.profile.real_name;
}

function toFetchResult(rows: WorkdayReportRow[]): IWorkdayFetchResult {
  // manager id, report ids
  const teams = new Map<WorkdayUserId, WorkdayUserId[]>();
  const users = new Map<WorkdayUserId, WorkdayReportRow>();

  for (const row of rows) {
    if (users.has(row.user_id)) {
      throw new Error('duplicate user in report');
    }
    users.set(row.user_id, row);
    if (row.super_ref) {
      if (teams.has(row.super_ref)) {
        teams.get(row.super_ref).push(row.user_id);
      } else {
        teams.set(row.super_ref, [row.user_id]);
      }
    }
  }
  return { teams, users };
}

interface UserInfo {
  slack?: Member;
  workday?: WorkdayReportRow;
}

/**
 * Reference: https://api.slack.com/types/user
 *
 * is_invited_user: Only present (and always true) when a user has been invited but has not yet signed in. Once the user signs in, this field is no longer present.
 * is_restricted: Indicates whether or not the user is a guest user. Use in combination with the is_ultra_restricted field to check if the user is a single-channel guest user.
 */

const shouldNewMemberBeActive = (member: Member) =>
  !member.is_invited_user && !member.is_restricted;

interface ValidationResult {
  total: number;
  missingUserIds: WorkdayReportRow[];
  duplicateUserIds: WorkdayReportRow[];
  missingEmailAddress: WorkdayReportRow[];
  duplicateEmailAddress: WorkdayReportRow[];
  invalidSuperRef: WorkdayReportRow[];
  missingActiveFlag: WorkdayReportRow[];
  valid: WorkdayReportRow[];
}

const sampleWorkdayIds = (rows: WorkdayReportRow[]): string =>
  rows
    .slice(0, 10)
    .map((row) => row.user_id)
    .join(', ');

const validate = (rows: WorkdayReportRow[]): ValidationResult => {
  const result: ValidationResult = {
    total: rows.length,
    missingUserIds: [],
    duplicateUserIds: [],
    missingEmailAddress: [],
    duplicateEmailAddress: [],
    invalidSuperRef: [],
    missingActiveFlag: [],
    valid: [],
  };
  const seenIds = new Set<WorkdayUserId>();
  const seenEmails = new Set<string>();
  const allIds = new Set<WorkdayUserId>(
    rows.filter((row) => !!row.user_id).map((row) => row.user_id),
  );

  for (const row of rows) {
    let valid = true;

    const missingId = !row.user_id;
    if (missingId) {
      result.missingUserIds.push(row);
      valid = false;
    }
    if (!missingId && seenIds.has(row.user_id)) {
      result.duplicateUserIds.push(row);
      valid = false;
    }

    const missingEmail = !row.email;
    if (missingEmail) {
      result.missingEmailAddress.push(row);
      valid = false;
    }
    if (!missingEmail && seenEmails.has(row.email)) {
      result.duplicateEmailAddress.push(row);
      valid = false;
    }

    // We handle missing `super_ref` users
    // as any non-existant user and skip creating a team for them
    // later so this is not an invalid case.
    if (row.super_ref && !allIds.has(row.super_ref)) {
      result.invalidSuperRef.push(row);
    }
    if (row.active === null || row.active === undefined) {
      result.missingActiveFlag.push(row);
      valid = false;
    }

    if (valid) {
      result.valid.push(row);
    }
    if (!missingId) {
      seenIds.add(row.user_id);
    }
    if (!missingEmail) {
      seenEmails.add(row.email);
    }
  }
  return result;
};
