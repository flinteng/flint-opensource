/* eslint-disable @typescript-eslint/naming-convention */
import { OrganizationsService } from '@backend/organizations/organizations.service';
import { UsersService } from '@backend/users/users.service';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { IGithubPull, parsePullUrl } from '@shared/github';
import { OrganizationToken } from '@shared/types';
import { readFile } from 'fs/promises';
import { App, Octokit } from 'octokit';
import path from 'path';
import {
  And,
  Between,
  FindManyOptions,
  IsNull,
  Not,
  Raw,
  Repository,
} from 'typeorm';

import { GithubWebhookEvent } from './GithubWebhookEvent';
import { GithubPull } from './github_pull.entity';
import {
  GetPullRequest,
  ListPullRequest,
  OrganizationMember,
} from './octokit.types';

@Injectable()
export class GithubService {
  private readonly logger = new Logger(GithubService.name);

  constructor(
    @InjectRepository(GithubPull)
    private readonly githubPulls: Repository<GithubPull>,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
    private readonly organizationService: OrganizationsService,
  ) {}

  private get appId() {
    return this.configService.getOrThrow('GITHUB_APP_ID');
  }

  private get privateKeyPath() {
    return path.resolve(
      this.configService.getOrThrow('GITHUB_APP_PRIVATE_KEY_PATH'),
    );
  }

  async findPullRequests(
    organizationToken: OrganizationToken,
    usernames: string[],
    startMergedDate: Date,
    endMergedDate: Date,
  ): Promise<IGithubPull[]> {
    return await this.githubPulls.find({
      where: {
        organizationToken,
        userLogin: Raw((alias) => `${alias} ILIKE ANY(:value)`, {
          value: usernames.map((u) => u.toLowerCase()),
        }),
        mergedDate: And(Not(IsNull()), Between(startMergedDate, endMergedDate)),
      },
    });
  }

  async handleClosedWebhookEvent(event: GithubWebhookEvent) {
    if (!event.pull_request.merged) {
      return;
    }

    const organization = await this.organizationService.getByGithubInstallation(
      event.installation.id,
    );

    if (!organization) {
      throw new Error('No organization found with matching installation');
    }

    await this.githubPulls.insert({
      token: GithubPull.generateToken(),
      title: event.pull_request.title,
      url: event.pull_request.html_url,
      userLogin: event.pull_request.user.login,
      installationId: event.installation.id,
      additions: event.pull_request.additions,
      description: event.pull_request.body,
      mergedDate: new Date(event.pull_request.merged_at),
      organizationToken: organization.token,
    });
  }

  find(options: FindManyOptions<GithubPull>) {
    return this.githubPulls.find(options);
  }

  findAndCount(options: FindManyOptions<GithubPull>) {
    return this.githubPulls.findAndCount(options);
  }

  async getRecentPulls(
    organizationToken: OrganizationToken,
    owner: string,
    repo: string,
  ) {
    const octokit = await this.getInstallationOctokit(organizationToken);
    const response = await octokit.rest.pulls.list({
      repo,
      owner,
      state: 'closed',
      sort: 'updated',
      direction: 'desc',
      per_page: 50,
    });
    const merged: ListPullRequest[] = response.data.filter(
      (pull) => !!pull.merged_at,
    );
    const fullMerged: GetPullRequest[] = [];
    for (const pull of merged) {
      const fullPull = await octokit.rest.pulls.get({
        repo,
        owner,
        pull_number: pull.number,
      });
      fullMerged.push(fullPull.data);
    }

    return fullMerged;
  }

  async findPullRequestUsers(
    pull: IGithubPull,
    organizationToken: OrganizationToken,
  ) {
    const octokit = await this.getInstallationOctokit(organizationToken);
    const logins: string[] = [];
    const emails: string[] = [];
    const { repo, number, owner } = parsePullUrl(pull.url);
    const pullDetails = { repo, pull_number: number, owner };
    const { data: reviews } = await octokit.rest.pulls.listReviews(pullDetails);
    for (const review of reviews) {
      logins.push(review.user.login);
      if (review.user.email) {
        emails.push(review.user.email);
      }
    }
    const { data: reviewComments } =
      await octokit.rest.pulls.listReviewComments(pullDetails);
    for (const comment of reviewComments) {
      logins.push(comment.user.login);
      if (comment.user.email) {
        emails.push(comment.user.email);
      }
    }
    const { data: comments } = await octokit.rest.issues.listComments({
      owner: pullDetails.owner,
      repo: pullDetails.repo,
      issue_number: pullDetails.pull_number,
    });
    for (const comment of comments) {
      logins.push(comment.user.login);
      if (comment.user.email) {
        emails.push(comment.user.email);
      }
    }
    const usersFound = await this.usersService.findUsersFromGithub(
      organizationToken,
      emails,
      logins,
    );
    const user = usersFound.find((user) => user.githubLogin === pull.userLogin);
    const collaborators = usersFound.filter(
      (user) => user.githubLogin !== pull.userLogin,
    );
    return { user, collaborators };
  }

  async seedPullRequests(
    organizationToken: OrganizationToken,
    mergedDate: Date,
  ) {
    this.logger.log(
      `[${organizationToken}] Seeding pull requests with mergedDate > ${mergedDate}`,
    );
    const octokit = await this.getInstallationOctokit(organizationToken);
    if (!octokit) {
      this.logger.error(`[${organizationToken}] Github installation missing`);
      throw new BadRequestException();
    }

    const { repositories, installationId } =
      await this.getOrganizationInstallation(organizationToken, octokit);

    for (const repository of repositories) {
      this.logger.log(
        `[${organizationToken}] Searching repository ${repository.name}`,
      );
      const [owner, repo] = repository.name.split('/');
      const githubPulls = await getPullsSince(
        mergedDate,
        owner,
        repo,
        octokit,
        installationId,
      );
      this.logger.log(
        `[${organizationToken}] Saving ${githubPulls.length} pull requests`,
      );
      await this.saveGithubPulls(githubPulls);
    }
  }

  private async saveGithubPulls(githubPulls: Array<Partial<GithubPull>>) {
    const saved: GithubPull[] = [];

    for (const githubPull of githubPulls) {
      const existingGithubPull = await this.githubPulls.findOneBy({
        url: githubPull.url,
        installationId: githubPull.installationId,
      });
      if (!existingGithubPull) {
        saved.push(this.githubPulls.create(githubPull));
      } else {
        existingGithubPull.additions = githubPull.additions;
        existingGithubPull.mergedDate = githubPull.mergedDate;
        existingGithubPull.description = githubPull.description;
        saved.push(existingGithubPull);
      }
    }

    await this.githubPulls.save(saved);
    return saved;
  }

  async listAccessibleRepositories(
    organizationToken: OrganizationToken,
    existingOctokit?: Octokit,
  ) {
    const octokit =
      existingOctokit ?? (await this.getInstallationOctokit(organizationToken));
    if (!octokit) {
      return null;
    }

    const {
      data: { repositories },
    } = await octokit.rest.apps.listReposAccessibleToInstallation();
    return repositories.map((repository) => ({
      name: repository.full_name,
      org: repository.owner.login,
    }));
  }

  async getOrganizationInstallation(
    organizationToken: OrganizationToken,
    octokit?: Octokit,
  ) {
    const installUrl = process.env.GITHUB_APP_INSTALL_URL;
    const organization = await this.organizationService.getByToken(
      organizationToken,
    );
    if (!organization.githubInstallationId) {
      return {
        installUrl,
      };
    }
    const repositories = await this.listAccessibleRepositories(
      organizationToken,
      octokit,
    );
    const org = repositories?.[0]?.org;
    return {
      repositories,
      installationId: organization.githubInstallationId,
      installUrl,
      org,
    };
  }

  async listAllMembers(organizationToken: OrganizationToken) {
    const octokit = await this.getInstallationOctokit(organizationToken);
    if (!octokit) {
      throw new BadRequestException();
    }
    const { org } = await this.getOrganizationInstallation(
      organizationToken,
      octokit,
    );
    let page = 1;
    let allMembers: OrganizationMember[] = [];
    while (true) {
      const { data: members } = await octokit.rest.orgs.listMembers({
        page,
        per_page: 100,
        org,
      });
      allMembers = allMembers.concat(members);
      if (members.length < 100) {
        break;
      }
      page++;
    }

    return allMembers;
  }

  private async getInstallationOctokit(organizationToken: OrganizationToken) {
    const organization = await this.organizationService.getByToken(
      organizationToken,
    );
    if (!organization.githubInstallationId) {
      return null;
    }

    const privateKey = await this.getPrivateKey();
    const app = new App({ privateKey, appId: this.appId });
    return await app.getInstallationOctokit(organization.githubInstallationId);
  }

  private async getPrivateKey() {
    const file = await readFile(this.privateKeyPath);
    return file.toString('utf-8');
  }
}

const getPullsSince = async (
  mergedDate: Date,
  owner: string,
  repo: string,
  octokit: Octokit,
  installationId: number,
) => {
  const githubPulls: Array<Partial<GithubPull>> = [];
  let oldestUpdatedDate = new Date();
  let page = 1;

  while (oldestUpdatedDate.getTime() > mergedDate.getTime() && page <= 50) {
    const response = await octokit.rest.pulls.list({
      repo,
      owner,
      state: 'closed',
      sort: 'updated',
      direction: 'desc',
      per_page: 10,
      page,
    });
    if (response.data.length === 0) {
      break;
    }

    oldestUpdatedDate = new Date(
      response.data[response.data.length - 1].updated_at,
    );
    const merged: ListPullRequest[] = response.data.filter(
      (pull) =>
        !!pull.merged_at &&
        new Date(pull.merged_at).getTime() >= mergedDate.getTime(),
    );

    for (const pull of merged) {
      const { data: fullPull } = await octokit.rest.pulls.get({
        repo,
        owner,
        pull_number: pull.number,
      });
      githubPulls.push({
        token: GithubPull.generateToken(),
        title: fullPull.title,
        url: fullPull.html_url,
        userLogin: fullPull.user.login,
        installationId,
        additions: fullPull.additions,
        description: fullPull.body,
        mergedDate: new Date(fullPull.merged_at),
      });
    }
    page++;
  }

  return githubPulls;
};
