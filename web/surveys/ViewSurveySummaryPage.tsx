import { useUserDetails } from '@client/UsersClient';
import {
  ISurveyDetails,
  SurveyCycleToken,
  sortedSurveyQuestions,
} from '@shared/surveys';
import { UserToken } from '@shared/types';
import { PageContent } from '@web/app/Page';
import { useApi } from '@web/common/useApi';
import { PageHeader } from '@web/components/PageHeader';
import { Pane } from '@web/components/Pane';
import { Column } from '@web/components/layout';
import { Header3 } from '@web/components/typography';
import { Skeleton } from 'antd';
import React from 'react';
import { useParams } from 'react-router-dom';

import { SurveyResponses } from './SurveyResponses';
import { ResponseSummaries } from './cycles/ResponseSummaries';

export const ViewSurveySummaryPage: React.FC = () => {
  const { surveyCycleToken, userToken } = useParams<{
    surveyCycleToken: SurveyCycleToken;
    userToken?: UserToken;
  }>();
  const { data: surveyDetails } = useApi<ISurveyDetails>(
    userToken
      ? `/survey-cycles/${surveyCycleToken}/team/${userToken}`
      : `/survey-cycles/${surveyCycleToken}/team`,
  );
  const { data: user } = userToken
    ? useUserDetails(userToken)
    : { data: undefined };

  if (!surveyDetails?.surveyCycle) {
    return (
      <PageContent>
        <PageHeader
          title={surveyDetails?.surveyCycle.name ?? ''}
          mobileTitle={surveyDetails?.surveyCycle.name ?? ''}
          navigateBack
          defaultNavigateBackTo="/requests"
        />
        <Skeleton />
      </PageContent>
    );
  }
  const sortedQuestions = sortedSurveyQuestions(surveyDetails.surveyCycle);
  const respondents =
    surveyDetails.participants?.filter(
      (participant) => !!participant.submittedDate,
    ) ?? [];
  return (
    <PageContent>
      <PageHeader
        title={surveyDetails?.surveyCycle.name ?? ''}
        mobileTitle={surveyDetails?.surveyCycle.name ?? ''}
        navigateBack
        defaultNavigateBackTo="/requests"
      />
      <Column gap={24}>
        <Header3>
          Aggregate Responses{user ? ` for ` + user.name + `'s Team` : ``}
        </Header3>
        <Pane>
          <ResponseSummaries
            questions={sortedQuestions}
            summaries={surveyDetails.summaries}
            participantMap={surveyDetails.participantMap}
            averageRatingTrendMap={surveyDetails.averageRatingTrendMap}
            currentSurveyCycleToken={surveyCycleToken}
            totalParticipants={surveyDetails.totalParticipants}
          />
        </Pane>
        {respondents.length > 0 && (
          <>
            <Header3>Individual Responses</Header3>
            {respondents.map((participant) => (
              <SurveyResponses
                key={participant.token}
                participant={participant}
                questions={sortedQuestions}
                trendMap={
                  surveyDetails.participantRatingTrendMaps?.[
                    participant.userToken
                  ]
                }
                currentSurveyCycleToken={surveyCycleToken}
              />
            ))}
          </>
        )}
      </Column>
    </PageContent>
  );
};
