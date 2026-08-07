import { GenerateReportOpts } from './GenerateReportOpts';

export const hasEnoughMessages = ({
  allMessages,
  minimumRequiredMessagesPerReport,
}: GenerateReportOpts): boolean =>
  allMessages.length >= minimumRequiredMessagesPerReport;
