import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { FeaturesService } from '@backend/features/features.service';
import { FeedbackService } from '@backend/feedback/feedback.service';
import { FeedbackRequestService } from '@backend/feedback/feedback_request.service';
import { ReviewCycle } from '@backend/review-cycles/review-cycle.entity';
import { UserNotificationsService } from '@backend/user-notifications/user-notifications.service';
import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createUserMap } from '@shared/createUserTokenNameMap';
import { Feature } from '@shared/features';
import { NotificationType } from '@shared/notitifications';
import {
  IReviewCycle,
  PeerReviewToken,
  PeerSelectionMethod,
  ReviewCycleToken,
  ShareMode,
} from '@shared/review-cycles';
import {
  FeedbackType,
  FeedbackVisibility,
  IUser,
  OrganizationToken,
  UserToken,
} from '@shared/types';
import { hasManager, isManagerOf } from '@shared/users';
import { partition } from 'lodash';
import {
  Equal,
  FindManyOptions,
  FindOneOptions,
  In,
  IsNull,
  Repository,
} from 'typeorm';

import {
  renderPeerFeedbackCycleCreated,
  renderPeerSelectionReminder,
  renderReportsPeersSelected,
  renderReportsPeersSelectedReminder,
} from './notifications';
import { PeerReview } from './peer-review.entity';

@Injectable()
export class PeerReviewsService {
  private readonly logger = new Logger(PeerReviewsService.name);

  constructor(
    @InjectRepository(PeerReview)
    private readonly peerReviews: Repository<PeerReview>,
    private readonly userNotificationsService: UserNotificationsService,
    private readonly usersService: UsersService,
    private readonly feedbackRequestService: FeedbackRequestService,
    private readonly feedbackService: FeedbackService,
    private readonly featuresService: FeaturesService,
  ) {}

  // returns true if the peer review was deleted or doesn't exist.
  async delete(
    organizationToken: OrganizationToken,
    reviewCycleToken: ReviewCycleToken,
    userToken: UserToken,
  ): Promise<boolean> {
    const peerReview = await this.peerReviews.findOne({
      where: {
        reviewCycleToken,
        organizationToken,
        user: { token: userToken },
      },
      relations: {
        user: true,
        selectedPeers: true,
        approvedPeers: true,
      },
    });
    if (!peerReview) {
      return true;
    }
    if (peerReview.feedbackRequestedDate) {
      return false;
    }
    await this.peerReviews.softRemove(peerReview);
    return true;
  }

  async createNewReview(userToken: UserToken, reviewCycle?: ReviewCycle) {
    const user = await this.usersService.getByToken(userToken);
    const token = PeerReview.generateToken();
    await this.peerReviews.insert({
      token,
      user,
      requestPeersDate: new Date(),
      reviewCycle,
      organizationToken: user.organizationToken,
      shareMode: reviewCycle?.peerReviewShareMode,
      selectionMethod: reviewCycle?.peerReviewSelectionMethod,
    });
    const suppress = await this.featuresService.booleanValue(
      Feature.SUPRESS_CYCLE_PEER_REQUEST_NOTIFICATIONS,
      user.organizationToken,
    );
    const adminOnly =
      reviewCycle?.peerReviewSelectionMethod === PeerSelectionMethod.ADMIN ||
      (await this.featuresService.booleanValue(
        Feature.ADMIN_ONLY_PEER_SELECTION,
        user.organizationToken,
      ));
    if (suppress || adminOnly) {
      return;
    }
    await this.userNotificationsService.send({
      recipient: user,
      ...renderPeerFeedbackCycleCreated(
        token,
        reviewCycle.token,
        reviewCycle.peerSelectionEndDate,
      ),
      type: NotificationType.PEER_REVIEW_CYCLE_CREATED,
    });
  }

  async sendPeerSelectionReminders(reviewCycle: ReviewCycle) {
    const suppress = await this.featuresService.booleanValue(
      Feature.SUPRESS_CYCLE_PEER_REQUEST_NOTIFICATIONS,
      reviewCycle.organizationToken,
    );
    const adminOnly =
      reviewCycle.peerReviewSelectionMethod === PeerSelectionMethod.ADMIN ||
      (await this.featuresService.booleanValue(
        Feature.ADMIN_ONLY_PEER_SELECTION,
        reviewCycle.organizationToken,
      ));
    if (suppress || adminOnly) {
      return;
    }

    const peerReviews = await this.peerReviews.find({
      where: {
        reviewCycleToken: reviewCycle.token,
        organizationToken: reviewCycle.organizationToken,
        peersSelectedDate: IsNull(),
        peersApprovedDate: IsNull(),
      },
      relations: {
        user: true,
        approvedPeers: true,
      },
    });

    for (const { token, user } of peerReviews) {
      await this.userNotificationsService.send({
        recipient: user,
        ...renderPeerSelectionReminder(token, reviewCycle.token),
        type: NotificationType.PEER_REVIEW_CYCLE_REMINDER,
      });
    }
  }

  async selectPeers(
    peerReviewToken: PeerReviewToken,
    peersSelected: IUser[],
    user?: ISessionUserSnapshot,
  ) {
    const peerReview = await this.peerReviews.findOne({
      where: {
        token: peerReviewToken,
      },
      relations: { user: true, reviewCycle: true },
    });
    if (user && peerReview.user.token !== user.token) {
      throw new BadRequestException();
    }

    const peerReviewMaxPeersPerParticipant =
      peerReview.reviewCycle.peerReviewMaxPeersPerParticipant;
    if (
      peerReviewMaxPeersPerParticipant > 0 &&
      peerReviewMaxPeersPerParticipant < peersSelected.length
    ) {
      throw new ConflictException({
        displayMessage: `Too many peers selected. The maximum is ${peerReviewMaxPeersPerParticipant}.`,
      });
    }

    const peerReviewMaxRequestsPerPeer =
      peerReview.reviewCycle.peerReviewMaxRequestsPerPeer;
    if (peerReviewMaxRequestsPerPeer > 0) {
      for (const peer of peersSelected) {
        const peerRequestCount = await this.findSelectedPeers(
          peerReview.reviewCycleToken,
          peer.token,
        );
        if (peerReviewMaxRequestsPerPeer < peerRequestCount + 1) {
          throw new ConflictException({
            displayMessage: `${peer.name} has been selected for too many peer reviews. Please select someone else.`,
          });
        }
      }
    }

    peerReview.peersSelectedDate = new Date();
    // remove peer review user if accidentally selected as a peer
    peerReview.selectedPeers = peersSelected.filter(
      (peer) => peer.token !== peerReview.user.token,
    );

    const selfNoApproval =
      peerReview.reviewCycle.peerReviewSelectionMethod ===
      PeerSelectionMethod.SELF_NO_APPROVAL;
    if (selfNoApproval) {
      peerReview.peersApprovedDate = new Date();
      peerReview.approvedPeers = peerReview.selectedPeers;
    }

    await this.peerReviews.save(peerReview);

    if (selfNoApproval) {
      if (peerReview.reviewCycle.peerReviewFeedbackRequested) {
        await this.requestPeerReviewFeedback(
          peerReview.reviewCycle,
          peerReview,
        );
      }
    } else {
      await this.requestPeerApproval(
        peerReview,
        peerReview.reviewCycle.peerApprovalEndDate,
      );
    }

    return peerReview;
  }

  async findSelectedPeers(
    reviewCycleToken: ReviewCycleToken,
    peerUserToken?: UserToken,
  ) {
    // This isn't very efficient, but should be fine for current cycle sizes.
    const peerReviewCount = await this.peerReviews.count({
      where: {
        reviewCycleToken: Equal(reviewCycleToken),
        selectedPeers: { token: Equal(peerUserToken) },
      },
      relations: { selectedPeers: true },
    });
    return peerReviewCount;
  }

  async approvePeers(
    peerReviewToken: PeerReviewToken,
    peersApproved: IUser[],
    sessionUser?: ISessionUserSnapshot,
  ) {
    const peerReview = await this.peerReviews.findOne({
      where: {
        token: peerReviewToken,
      },
      relations: { user: true, reviewCycle: true },
    });
    if (sessionUser && !isManagerOf(peerReview.user, sessionUser.token)) {
      throw new BadRequestException();
    }

    peerReview.peersApprovedDate = new Date();
    // remove peer review user if accidentally added to approved peers list
    peerReview.approvedPeers = peersApproved.filter(
      (peer) => peer.token !== peerReview.user.token,
    );
    await this.peerReviews.save(peerReview);

    // if cycle peer feedback already requested, automatically
    // request feedback from the approved peers
    if (peerReview.reviewCycle.peerReviewFeedbackRequested) {
      await this.requestPeerReviewFeedback(peerReview.reviewCycle, peerReview);
    }

    return peerReview;
  }

  async modifyPeers(
    peerReviewToken: PeerReviewToken,
    peersApproved: IUser[],
    sessionUser?: ISessionUserSnapshot,
  ) {
    const peerReview = await this.peerReviews.findOne({
      where: {
        token: peerReviewToken,
      },
      relations: { user: true, reviewCycle: true, approvedPeers: true },
    });
    if (sessionUser && !isManagerOf(peerReview.user, sessionUser.token)) {
      throw new BadRequestException();
    }
    if (!peerReview.peersApprovedDate) {
      throw new BadRequestException();
    }
    const originalPeers = peerReview.approvedPeers;
    peerReview.approvedPeers = peersApproved;
    await this.peerReviews.save(peerReview);

    const existingPeersMap = createUserMap(originalPeers);

    if (peerReview.reviewCycle.peerReviewFeedbackRequested) {
      const newPeers: IUser[] = [];
      for (const peer of peersApproved) {
        if (!existingPeersMap[peer.token]) {
          newPeers.push(peer);
        }
      }
      await this.requestPeerReviewFeedback(
        peerReview.reviewCycle,
        peerReview,
        newPeers,
      );
    }

    const peersApprovedMap = createUserMap(peersApproved);
    const removedPeers: IUser[] = [];
    for (const peer of originalPeers) {
      if (!peersApprovedMap[peer.token]) {
        removedPeers.push(peer);
      }
    }
    if (removedPeers.length === 0) {
      return;
    }
    const [feedbackRequests] = await this.feedbackRequestService.findAndCount({
      where: [
        {
          reviewCycleToken: peerReview.reviewCycle.token,
          receiverToken: Equal(peerReview.user.token),
          giverToken: In(removedPeers.map((u) => u.token)),
        },
      ],
      relations: {
        feedback: true,
        receiver: true,
        giver: true,
      },
    });
    const [complete, incomplete] = partition(feedbackRequests, 'feedback');

    // We prevent removing users who already gave feedback.
    if (complete.length > 0) {
      peerReview.approvedPeers = [
        ...peerReview.approvedPeers,
        ...complete.map((fr) => fr.giver),
      ];
      await this.peerReviews.save(peerReview);
    }
    await this.feedbackRequestService.delete(incomplete);
  }

  async requestPeerApproval(
    peerReview: PeerReview,
    peerSelectionEndDate: Date,
  ) {
    const skipManagerNotification = await this.featuresService.booleanValue(
      Feature.SKIP_MANAGER_CYCLE_NOTIFICATIONS,
      peerReview.organizationToken,
    );
    const manager = await this.usersService.getPrimaryManagerOf(
      peerReview.user,
    );

    // TODO(james) is skipping users without a manager sufficient here?
    // Presumably manager approval doesn't make sense in this rare, if not impossible, case
    if (!manager || skipManagerNotification) {
      return;
    }

    await this.userNotificationsService.send({
      recipient: manager,
      ...renderReportsPeersSelected(
        peerReview.user.name,
        peerReview.token,
        peerReview.reviewCycleToken,
        peerSelectionEndDate,
      ),
      type: NotificationType.REPORT_PEERS_SELECTED,
    });
  }

  async sendPeerApprovalReminders(reviewCycle: IReviewCycle) {
    const skipManagerNotification = await this.featuresService.booleanValue(
      Feature.SKIP_MANAGER_CYCLE_NOTIFICATIONS,
      reviewCycle.organizationToken,
    );
    if (skipManagerNotification) {
      return;
    }

    const peerReviews = await this.peerReviews.find({
      where: {
        reviewCycleToken: reviewCycle.token,
        organizationToken: reviewCycle.organizationToken,
        peersApprovedDate: IsNull(),
      },
      relations: {
        user: true,
      },
    });

    for (const { token, user } of peerReviews) {
      if (!hasManager(user)) {
        continue;
      }
      const manager = await this.usersService.getPrimaryManagerOf(user);
      await this.userNotificationsService.send({
        recipient: manager,
        ...renderReportsPeersSelectedReminder(
          user.name,
          token,
          reviewCycle.token,
        ),
        type: NotificationType.REPORT_PEERS_SELECTED_REMINDER,
      });
    }
  }

  findOne(options: FindOneOptions<PeerReview>) {
    return this.peerReviews.findOne(options);
  }

  findAndCount(options: FindManyOptions<PeerReview>) {
    return this.peerReviews.findAndCount(options);
  }

  count(options: FindManyOptions<PeerReview>) {
    return this.peerReviews.count(options);
  }

  async requestReviewCyclePeerFeedback(reviewCycle: IReviewCycle) {
    const peerReviews = await this.peerReviews.find({
      where: {
        reviewCycleToken: reviewCycle.token,
      },
      relations: {
        user: true,
        approvedPeers: true,
      },
    });
    this.logger.log(
      `Requesting feedback for ${peerReviews.length} peer reviews`,
    );
    for (const peerReview of peerReviews) {
      if (!(peerReview.approvedPeers?.length > 0)) {
        this.logger.log(
          `Skipping requesting feedback for ${peerReview.user.name} since they have no approved peers`,
        );
        continue;
      }
      this.logger.log(
        `Requesting feedback for ${peerReview.user.name} from ${peerReview.approvedPeers.length} peers`,
      );
      try {
        await this.requestPeerReviewFeedback(reviewCycle, peerReview);
      } catch (error) {
        this.logger.error(
          `Failed to request peer review feedback: ${peerReview.token}`,
        );
        this.logger.error(error.message, error.stack, error.context);
      }
    }
  }

  async requestPeerReviewFeedback(
    reviewCycle: ReviewCycle,
    peerReview: PeerReview,
    newPeers?: IUser[],
  ) {
    const peers =
      newPeers?.filter((peer) =>
        peerReview.approvedPeers.some((u: IUser) => u.token === peer.token),
      ) ?? peerReview.approvedPeers;
    // Remove fallback after `peerReviewTemplateToken` backfill is done.
    const questionSetToken =
      reviewCycle.peerReviewTemplateToken ?? 'frt_peer_factoryfix';
    for (const peer of peers) {
      const visibility = peerReview.feedbackReleasedDate
        ? FeedbackVisibility.RECEIVER_MANAGER
        : FeedbackVisibility.MANAGER_ONLY;
      await this.feedbackRequestService.requestFeedback({
        attrs: {
          organizationToken: peerReview.user.organizationToken,
          giverToken: peer.token,
          requesterToken: peerReview.user.token,
          receiverToken: peerReview.user.token,
          visibility,
          type: FeedbackType.TEMPLATE,
          questionSetToken,
          reviewCycleToken: peerReview.reviewCycleToken,
        },
        notify: true /* notify */,
        dueDate: reviewCycle.peerFeedbackEndDate,
      });
    }
    if (!peerReview.feedbackRequestedDate) {
      peerReview.feedbackRequestedDate = new Date();
      await this.peerReviews.save(peerReview);
    }
  }

  // Returns true if the feedback was released, false if it was already released.
  async releasePeerFeedback(
    reviewCycleToken: ReviewCycleToken,
    receiverToken: UserToken,
  ): Promise<boolean> {
    const peerReview = await this.peerReviews.findOne({
      where: {
        reviewCycleToken,
        user: {
          token: receiverToken,
        },
      },
      relations: {
        user: true,
      },
    });
    if (!peerReview) {
      return false;
    }

    if (peerReview.feedbackReleasedDate) {
      return false;
    }

    if (peerReview.shareMode === ShareMode.NOT_SHARED) {
      return false;
    }

    await this.feedbackService.updateVisibility(
      {
        reviewCycleToken,
        receiverToken,
        type: FeedbackType.TEMPLATE,
      },
      FeedbackVisibility.RECEIVER_MANAGER,
    );
    peerReview.feedbackReleasedDate = new Date();
    await this.peerReviews.save(peerReview);
    return true;
  }
}
