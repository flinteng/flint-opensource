import { BedrockReportType } from '@shared/bedrock';

import { IStatusReport } from './generators/BasicWorkReportGenerator';
import { IStatusReportExplicitUserId } from './generators/ExplicitUserIdWorkReportGenerator';
import { IStatusReportGroupedPullRequests } from './generators/GroupedPullRequestsWorkReportGenerator';
import { IStatusReportSyntheticPrAndTicket } from './generators/SyntheticPrAndTicketWorkReportGenerator';
import { IStatusReportSyntheticPrAndTicketV2 } from './generators/SyntheticPrAndTicketWorkReportGeneratorV2';
import { IStatusReportSyntheticPullRequests } from './generators/SyntheticPullRequestsWorkReportGenerator';
import { IStatusReportWithMessage } from './generators/WithMessageWorkReportGenerator';

export interface IBaseBedrockReport {
  type: BedrockReportType;
}

export interface IBasicBedrockReport {
  type: BedrockReportType.BASIC;
  output: IStatusReport;
}

export interface IWithMessageBedrockReport {
  type: BedrockReportType.WITH_MESSAGE;
  output: IStatusReportWithMessage;
}

export interface ISyntheticPullRequestsBedrockReport {
  type: BedrockReportType.SYNTHETIC_PULL_REQUESTS;
  output: IStatusReportSyntheticPullRequests;
}

export interface IGroupedPullRequestsBedrockReport {
  type: BedrockReportType.GROUPED_PULL_REQUESTS;
  output: IStatusReportGroupedPullRequests;
}

export interface IExplicitUserIdBedrockReport {
  type: BedrockReportType.EXPLICIT_USER_ID;
  output: IStatusReportExplicitUserId;
}

export interface ISyntheticPrAndTicketBedrockReport {
  type: BedrockReportType.SYNTHETIC_PR_AND_TICKET;
  output: IStatusReportSyntheticPrAndTicket;
}

export interface ISyntheticPrAndTicketBedrockReportV2 {
  type: BedrockReportType.SYNTHETIC_PR_AND_TICKET_V2;
  output: IStatusReportSyntheticPrAndTicketV2;
}

export type IBedrockReport =
  | IBasicBedrockReport
  | IWithMessageBedrockReport
  | ISyntheticPullRequestsBedrockReport
  | IGroupedPullRequestsBedrockReport
  | IExplicitUserIdBedrockReport
  | ISyntheticPrAndTicketBedrockReport
  | ISyntheticPrAndTicketBedrockReportV2;
