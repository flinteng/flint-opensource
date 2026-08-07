import { BedrockReportStatistics } from '@shared/bedrock';
import { ChatCompletionCreateParamsBase } from 'openai/resources/chat/completions';

/*
From https://www.reddit.com/r/typescript/comments/128oibu/question_about_discriminated_unions_and_generics/:
"Whenever you have a generic that is expanding to Thing<A|B> and you want Thing<A> | Thing<B>, 
you can use distributive conditional types"
*/
export type ReportResponse<R> = R extends any
  ? {
      report: R;
      prompt: ChatCompletionCreateParamsBase['messages'];
      statistics: BedrockReportStatistics;
    }
  : never;
