import { ProductName, productDetails } from '@shared/reflections';

export const releasedContent = ({
  managerReviewReleased,
  feedbackReleased,
  managerReviewProductName,
}: {
  managerReviewReleased: boolean;
  feedbackReleased: boolean;
  managerReviewProductName: ProductName;
}): { content: string; count: number } => {
  const reviewStr = productDetails(managerReviewProductName).lowerCase;
  const content = [
    managerReviewReleased ? reviewStr : null,
    feedbackReleased ? 'peer feedback' : null,
  ].filter((s) => !!s);
  return {
    content: content.join(' and '),
    count: content.length,
  };
};
