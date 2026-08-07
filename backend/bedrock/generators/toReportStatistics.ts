import { BedrockReportStatistics } from '@shared/bedrock';

import { GenerateReportOpts } from './GenerateReportOpts';

export const toReportStatistics = ({
  user,
  allMessages,
  pullRequests,
  completeTickets,
}: GenerateReportOpts): BedrockReportStatistics => {
  return {
    userMessagesSeen: allMessages.filter((m) => m.user === user.slackId).length,
    messagesSeen: allMessages.length,
    pullRequestsSeen: pullRequests.length,
    completeTicketsSeen: completeTickets.filter(
      (t) => t.assigneeSlackId === user.slackId,
    ).length,
  };
};
