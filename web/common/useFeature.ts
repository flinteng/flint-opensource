import { Feature, featureDefaults } from '@shared/features';
import { useAuth } from '@web/auth/useAuth';

export const useFeature = (feature: Feature) => {
  const { features } = useAuth();
  return (
    features?.find((f) => f.feature === feature) ?? featureDefaults[feature]
  );
};
