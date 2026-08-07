import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { Injectable, Logger } from '@nestjs/common';
import { OrganizationToken, UserToken } from '@shared/types';
import { sign, verify } from 'jsonwebtoken';

interface StateObject {
  userToken: UserToken;
  organizationToken: OrganizationToken;
  now: Date | string;
  random: number;
}
// Heavily based on Slack's implementation of state verification.
// https://github.com/slackapi/node-slack-sdk/blob/e1eeac9f0b115bd6d816892c852c70b9c1a7283f/packages/oauth/src/state-stores/clear-state-store.ts
@Injectable()
export class StateVerifier {
  private readonly logger = new Logger(StateVerifier.name);
  private readonly stateSecret: string = process.env.JIRA_STATE_SECRET;
  private readonly stateExpirationSeconds: number = 600;
  constructor() {
    if (!this.stateSecret) {
      throw new Error(
        'Can not initialize StateVerifier without JIRA_STATE_SECRET set',
      );
    }
  }

  async generateState(currentUser: ICustomerUserSnapshot): Promise<string> {
    const source: StateObject = {
      organizationToken: currentUser.organizationToken,
      userToken: currentUser.token,
      now: new Date().toJSON(),
      random: Math.floor(Math.random() * 1000000),
    };

    return sign(source, this.stateSecret);
  }

  async verifyState(
    currentUser: ICustomerUserSnapshot,
    state: string,
  ): Promise<boolean> {
    const now = new Date();
    let decoded: StateObject;
    try {
      decoded = verify(state, this.stateSecret) as StateObject;
    } catch (e) {
      this.logger.log(`Failed to decode jira state object. (error: ${e})`);
      return false;
    }

    const generatedAt = new Date(decoded.now);
    const passedSeconds = Math.floor(
      (now.getTime() - generatedAt.getTime()) / 1000,
    );

    if (passedSeconds > this.stateExpirationSeconds) {
      this.logger.log(
        `Jira state value for ${decoded.userToken} in ${decoded.organizationToken} is already expired`,
      );
      return false;
    }

    if (
      currentUser.token !== decoded.userToken ||
      currentUser.organizationToken !== decoded.organizationToken
    ) {
      this.logger.log(
        `${currentUser.token} of ${currentUser.organizationToken} is attempting to use an oauth state from ${decoded.userToken} of ${decoded.organizationToken}`,
      );
      return false;
    }
    return true;
  }
}
