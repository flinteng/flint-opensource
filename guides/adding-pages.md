# Adding Pages

This guide covers how to add new pages to the Flint web application, including both authenticated (internal) and public pages.

## Overview

Flint uses React Router v6 for routing. Pages can be:
- **Public pages** - Accessible without authentication (login, signup)
- **Authenticated pages** - Require login with optional role-based access control
- **Feature-flagged pages** - Conditionally rendered based on feature flags

## Prerequisites

- Basic React and TypeScript knowledge
- Understanding of React Router v6
- Familiarity with the role system (see [Authentication & Authorization](./authentication-authorization.md))

## Step-by-Step Guide

### 1. Create the Page Component

Create your page component in the appropriate directory under `web/`:

```tsx
// web/my-feature/MyFeaturePage.tsx
import { PageContent } from '@web/app/Page';
import { PageHeader } from '@web/components/PageHeader';
import { Column } from '@web/components/layout';
import { useAuth } from '@web/auth/useAuth';
import React from 'react';

export const MyFeaturePage: React.FC = () => {
  const { user: currentUser } = useAuth();

  return (
    <PageContent>
      <PageHeader
        title="My Feature"
        description="Description of what this page does"
        navigateBack  // Optional: shows back button
      />
      <Column gap={16}>
        {/* Page content goes here */}
        <div>Hello, {currentUser.displayName}!</div>
      </Column>
    </PageContent>
  );
};
```

**Key Components:**
- `PageContent` - Main page wrapper (handles max-width, padding)
- `PageHeader` - Standard page header with title, description, actions
- `Column`, `Row` - Layout components (see [Adding Components](./adding-components.md))

### 2. Add Route to AppRoutes

Edit `web/app/AppRoutes.tsx` to add your route:

#### Public Page (No Authentication Required)

```tsx
import { MyPublicPage } from '@web/my-feature/MyPublicPage';

// In AppRoutes component:
<Route path="/my-public-page" element={<MyPublicPage />} />
```

#### Authenticated Page (Any Logged-In User)

```tsx
import { MyFeaturePage } from '@web/my-feature/MyFeaturePage';
import { CUSTOMER_USER_ROLES } from '@shared/types';

// In AppRoutes component:
<Route
  path="my-feature"
  element={<RolesRouteGuard roles={CUSTOMER_USER_ROLES} />}
>
  <Route index element={<MyFeaturePage />} />
</Route>
```

#### Page with Role Restrictions

```tsx
import { CUSTOMER_ADMIN_ROLES } from '@shared/types';

// Only admins can access:
<Route
  path="admin-feature"
  element={<RolesRouteGuard roles={CUSTOMER_ADMIN_ROLES} />}
>
  <Route index element={<AdminFeaturePage />} />
</Route>
```

**Available Role Constants** (from `@shared/types`):
- `CUSTOMER_USER_ROLES` - All customer users (Admin, Enrolled, Employee, HR Admin, HRBP)
- `CUSTOMER_ADMIN_ROLES` - Admins only (Admin, HR Admin)
- `FLINT_INTERNAL_USER_ROLES` - Super and Operations users
- `FULL_ADMIN_ROLES` - HR Admin, Super, Operations

#### Nested Routes

For pages with sub-routes (like `/goals` and `/goals/:goalToken`):

```tsx
<Route
  path="my-feature"
  element={<RolesRouteGuard roles={CUSTOMER_USER_ROLES} />}
>
  <Route index element={<MyFeatureListPage />} />
  <Route path="new" element={<CreateMyFeaturePage />} />
  <Route path=":featureToken" element={<MyFeatureDetailPage />} />
</Route>
```

Access parameters in the page:
```tsx
import { useParams } from 'react-router-dom';

export const MyFeatureDetailPage: React.FC = () => {
  const { featureToken } = useParams<{ featureToken: FeatureToken }>();
  // Use featureToken...
};
```

### 3. Add Navigation Links (Optional)

If the page should be accessible from navigation, update the relevant navigation component:

**Main Navigation** (`web/app/navigation/`):
```tsx
// Example: Add to side navigation
<NavigationLink to="/my-feature" icon={<StarOutlined />}>
  My Feature
</NavigationLink>
```

**Tab Navigation** (within a feature):
```tsx
import { Tabs } from 'antd';

<Tabs
  activeKey={activeTab}
  items={[
    { key: 'overview', label: 'Overview', children: <OverviewTab /> },
    { key: 'my-feature', label: 'My Feature', children: <MyFeatureTab /> },
  ]}
/>
```

### 4. Add Feature Flag (Optional)

If the page should be behind a feature flag:

**Step A: Define the feature flag** (see [Adding Feature Flags](./adding-feature-flags.md)):
```typescript
// shared/features.ts
export enum Feature {
  MY_FEATURE_ENABLED = 'MY_FEATURE_ENABLED',
}

export const featureDefaults: Record<Feature, IFeatureValue> = {
  [Feature.MY_FEATURE_ENABLED]: { booleanValue: false },
};
```

**Step B: Conditionally render the route:**
```tsx
import { useFeature } from '@web/common/useFeature';
import { Feature } from '@shared/features';

const MyFeaturePage = () => {
  const { booleanValue: myFeatureEnabled } = useFeature(Feature.MY_FEATURE_ENABLED);

  return (
    <Routes>
      {/* Other routes */}

      {myFeatureEnabled && (
        <Route
          path="my-feature"
          element={<RolesRouteGuard roles={CUSTOMER_USER_ROLES} />}
        >
          <Route index element={<MyFeaturePage />} />
        </Route>
      )}
    </Routes>
  );
};
```

### 5. Handle Mobile vs Desktop (Optional)

For different layouts on mobile:

```tsx
import { useResponsive } from 'react-responsive';

export const MyFeaturePage: React.FC = () => {
  const { isMobile } = useResponsive();

  if (isMobile) {
    return <MyFeatureMobileView />;
  }

  return <MyFeatureDesktopView />;
};
```

Or conditionally style:
```tsx
<Column gap={isMobile ? 8 : 16}>
  {/* Content */}
</Column>
```

## Testing

1. **Start the dev server:**
   ```bash
   npm run web
   npm run backend
   ```

2. **Navigate to your page:**
   - Direct URL: `http://localhost:8080/my-feature`
   - Via navigation links

3. **Test authentication:**
   - Try accessing while logged out (should redirect to login)
   - Try with different user roles
   - Verify unauthorized users see 403 or are redirected

4. **Test routing:**
   - Direct URL access
   - Navigation from other pages
   - Browser back/forward buttons
   - Page refresh (should maintain state)

## Common Patterns

### Login Redirect

When a user tries to access an authenticated page while logged out:
1. User is redirected to `/auth/login`
2. Original path is stored in `localStorage`
3. After login, user is redirected back to original path

### Query Parameters

```tsx
import { useSearchParams } from 'react-router-dom';

export const MyPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get('view') || 'default';

  // Update URL: /my-page?view=list
  setSearchParams({ view: 'list' });
};
```

### Programmatic Navigation

```tsx
import { useNavigate } from 'react-router-dom';

export const MyComponent = () => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate('/my-feature/123');
    // Or with state:
    navigate('/my-feature/123', { state: { from: 'dashboard' } });
  };
};
```

## Common Pitfalls

1. **Missing RolesRouteGuard**
   - Always wrap authenticated routes with `RolesRouteGuard`
   - Double-check role constants match intended access

2. **Incorrect nesting**
   - Parent route must have `element={<RolesRouteGuard ... />}`
   - Child routes must be inside parent `<Route>` element

3. **Feature flag not defined**
   - Add feature to `shared/features.ts` before using
   - Set appropriate default value (usually `false` for new features)

4. **Mobile not considered**
   - Test on mobile viewport (Chrome DevTools)
   - Use `isMobile` check for responsive layouts

5. **Missing imports**
   - Import page component before adding route
   - Import all necessary types (`CUSTOMER_USER_ROLES`, etc.)

## Example: Complete Page Setup

Here's a complete example adding a "Team Goals" page:

```tsx
// web/team-goals/TeamGoalsPage.tsx
import { PageContent } from '@web/app/Page';
import { PageHeader } from '@web/components/PageHeader';
import { Column } from '@web/components/layout';
import { Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import React from 'react';

export const TeamGoalsPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <PageContent>
      <PageHeader
        title="Team Goals"
        description="Collaborative goals for your team"
        extras={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/team-goals/new')}
          >
            New Goal
          </Button>
        }
      />
      <Column gap={16}>
        {/* Goal list content */}
      </Column>
    </PageContent>
  );
};

// web/app/AppRoutes.tsx (add this route)
import { TeamGoalsPage } from '@web/team-goals/TeamGoalsPage';

<Route
  path="team-goals"
  element={<RolesRouteGuard roles={CUSTOMER_USER_ROLES} />}
>
  <Route index element={<TeamGoalsPage />} />
  <Route path="new" element={<CreateTeamGoalPage />} />
  <Route path=":goalToken" element={<TeamGoalDetailPage />} />
</Route>
```

## Related Guides

- [Adding Components](./adding-components.md) - Creating reusable UI components
- [Authentication & Authorization](./authentication-authorization.md) - Understanding roles and guards
- [Adding Feature Flags](./adding-feature-flags.md) - Feature flagging pages
- [Exposing APIs](./exposing-apis.md) - Creating backend APIs for your page

## Real Examples in Codebase

- **Simple page:** `web/goals/GoalsPage.tsx` with list and detail views
- **Admin page:** `web/admin/` pages with admin-only access
- **Public page:** `web/auth/LoginPage.tsx` for unauthenticated users
- **Complex routing:** `web/review-cycles/` with nested routes and tabs
