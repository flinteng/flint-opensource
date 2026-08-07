import { LOGIN_REDIRECT_PATH_KEY } from '@shared/constants';
import { useOrganizationFilter } from '@web/app/organizationFilter';
import localStorage from '@web/common/localStorage';
import * as React from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from './useAuth';

export const LoginRedirect: React.FC = () => {
  const navigate = useNavigate();
  const { isInternal } = useAuth();
  const { organizationTokenFilter } = useOrganizationFilter();

  React.useEffect(() => {
    const loginRedirectPath = localStorage.getItem(LOGIN_REDIRECT_PATH_KEY);
    let redirectTo;
    if (loginRedirectPath?.length > 0 && loginRedirectPath !== '/auth/login') {
      redirectTo = loginRedirectPath;
      localStorage.setItem(LOGIN_REDIRECT_PATH_KEY, '');
    } else if (isInternal) {
      redirectTo = organizationTokenFilter
        ? `/organizations/${organizationTokenFilter}/users`
        : '/app/config';
    } else {
      redirectTo = '/home';
    }
    // Unsure why this setTimeout was needed for internal users hitting /redirect
    // redirectTo path is computed correctly by navigate() fails without setTimeout
    setTimeout(() => {
      navigate(redirectTo, { replace: true });
    }, 0);
  }, []);

  return null;
};
