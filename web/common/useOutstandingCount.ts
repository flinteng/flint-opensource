import { useAuth } from '@web/auth/useAuth';
import { useApi } from '@web/common/useApi';

export const useOutstandingCount = () => {
  const { isInternal } = useAuth();
  const { data: outstandingTaskCount, mutate: reloadOutstandingTaskCount } =
    useApi<number>(isInternal ? null : '/tasks/outstandingCount');
  return { outstandingTaskCount, reloadOutstandingTaskCount };
};
