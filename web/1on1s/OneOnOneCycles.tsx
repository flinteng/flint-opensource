import { SyncOutlined } from '@ant-design/icons';
import { useGetLatestParticipantSummary } from '@client/ReviewCyclesClient';
import { Feature } from '@shared/features';
import { formatDate } from '@shared/formatDate';
import { IReflection, productDetails } from '@shared/reflections';
import {
  IReviewCycle,
  IReviewCycleParticipantSummary,
} from '@shared/review-cycles';
import { UserToken } from '@shared/types';
import { useAuth } from '@web/auth/useAuth';
import { useFeature } from '@web/common/useFeature';
import { Column, Spacer, WrapRow } from '@web/components/layout';
import { Header2, SubduedText, Text } from '@web/components/typography';
import * as React from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';

enum ReviewType {
  SELF = 'SELF',
  MANAGER = 'MANAGER',
}

export const OneOnOneCycles: React.FC<{ userToken: UserToken }> = ({
  userToken,
}) => {
  const { user } = useAuth();
  const { booleanValue: cyclesIn1On1sEnabled } = useFeature(
    Feature.ENABLE_CYCLES_IN_1ON1s,
  );
  if (!cyclesIn1On1sEnabled) {
    return null;
  }

  const { data } = useGetLatestParticipantSummary(userToken);
  if (!data) {
    return null;
  }

  const reviewCycleParticipantSummary: IReviewCycleParticipantSummary = data;
  const reviewCycle = reviewCycleParticipantSummary.reviewCycle;
  const selfReview = reviewCycleParticipantSummary.selfReview;
  const managerReview = reviewCycleParticipantSummary.managerReview;
  if (!selfReview && !managerReview) {
    return null;
  }

  return (
    <Column>
      <Link to={`/cycles/${reviewCycle.token}`}>
        <Header2>{reviewCycle.name}</Header2>
      </Link>
      {selfReview && (
        <>
          <Spacer size={8} />
          {selfReview.completedDate ? (
            // If the self review is complete, link to it.
            <Link to={`/reflections/${selfReview.token}`}>
              <OneOnOneReviewRow
                reviewCycle={reviewCycle}
                review={selfReview}
                reviewType={ReviewType.SELF}
              />
            </Link>
          ) : user.token === userToken ? (
            // If the receiver of the self review is the viewer, link to the edit page.
            <Link to={`/reflections/${selfReview.token}/edit`}>
              <OneOnOneReviewRow
                reviewCycle={reviewCycle}
                review={selfReview}
                reviewType={ReviewType.SELF}
              />
            </Link>
          ) : (
            // Otherwise, do not link to it.
            <OneOnOneReviewRow
              reviewCycle={reviewCycle}
              review={selfReview}
              reviewType={ReviewType.SELF}
            />
          )}
        </>
      )}
      {managerReview && (
        <>
          <Spacer size={8} />
          {managerReview.sharedDate ||
          (user.token === managerReview.authorToken &&
            managerReview.completedDate) ? (
            // If the manager review is shared, or the manager review is complete and
            // the viewer is the manager, link to it.
            <Link
              to={`/cycles/${reviewCycle.token}/users/${userToken}/reflection`}
            >
              <OneOnOneReviewRow
                reviewCycle={reviewCycle}
                review={managerReview}
                reviewType={ReviewType.MANAGER}
              />
            </Link>
          ) : user.token === managerReview.authorToken ? (
            // Otherwis, if the viewer is the manager, link to the edit page.
            <Link
              to={`/cycles/${reviewCycle.token}/users/${userToken}/reflection/edit`}
            >
              <OneOnOneReviewRow
                reviewCycle={reviewCycle}
                review={managerReview}
                reviewType={ReviewType.MANAGER}
              />
            </Link>
          ) : (
            // Otherwise, do not link to it.
            <OneOnOneReviewRow
              reviewCycle={reviewCycle}
              review={managerReview}
              reviewType={ReviewType.MANAGER}
            />
          )}
        </>
      )}
    </Column>
  );
};

const OneOnOneReviewRow: React.FC<{
  reviewCycle: IReviewCycle;
  review: IReflection;
  reviewType: ReviewType;
}> = ({ reviewCycle, review, reviewType }) => {
  const reviewProduct =
    reviewType === ReviewType.SELF
      ? productDetails(reviewCycle.selfReflectionProductName)
      : productDetails(reviewCycle.managerReviewProductName);
  const doneDate =
    reviewType === ReviewType.SELF ? review.completedDate : review.sharedDate;
  return (
    <WrapRow key={review.authorToken}>
      <CheckmarkContainer>
        <SyncOutlined />
      </CheckmarkContainer>
      <Spacer size={14} />
      <Text style={{ lineHeight: '18px' }}>
        {reviewType === ReviewType.SELF ? 'Self ' : 'Manager '}
        {reviewProduct.lowerCase}
      </Text>
      {doneDate ? (
        <>
          <Spacer size={6} />
          <SubduedText style={{ whiteSpace: 'nowrap', lineHeight: '18px' }}>
            {formatDate(doneDate)}
          </SubduedText>
        </>
      ) : (
        <>
          <Spacer size={6} />
          <SubduedText style={{ whiteSpace: 'nowrap', lineHeight: '18px' }}>
            Not {reviewType === ReviewType.SELF ? 'submitted' : 'shared'}
          </SubduedText>
        </>
      )}
    </WrapRow>
  );
};

const CheckmarkContainer = styled.div`
  width: 20px;
  height: 20px;
  background: var(--complimentary-color);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-weight: bold;
`;
