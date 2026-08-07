# Adding Feature Flags

This guide covers how to add and use feature flags for gradual rollouts, A/B testing, and feature toggles in Flint.

## Overview

Feature flags in Flint allow you to:
- Enable/disable features per organization
- Gradually roll out features
- A/B test different variations
- Use boolean, number, or string values
- Override defaults on a per-organization basis

## Prerequisites

- Understanding of backend services and frontend hooks
- Basic TypeScript knowledge

## Architecture

- **Definitions**: `shared/features.ts` - enum and default values
- **Storage**: `backend/features/feature_override.entity.ts` - per-organization overrides
- **Backend Service**: `backend/features/features.service.ts` - API to read flags
- **Frontend Hook**: `web/common/useFeature.ts` - React hook to read flags
- **Admin UI**: Can be managed via internal admin pages

## Step-by-Step Guide

### 1. Define the Feature Flag

Edit `shared/features.ts` to add your feature:

```typescript
// shared/features.ts

export enum Feature {
  // ... existing features
  MY_NEW_FEATURE = 'MY_NEW_FEATURE',
}

export interface IFeatureValue {
  booleanValue?: boolean;
  numberValue?: number;
  stringValue?: string;
}

export const featureDefaults: Record<Feature, IFeatureValue> = {
  // ... existing defaults
  [Feature.MY_NEW_FEATURE]: {
    booleanValue: false, // Default: disabled for all orgs
  },
};
```

**Feature Value Types:**

**Boolean** (most common):
```typescript
[Feature.MY_NEW_FEATURE]: {
  booleanValue: false, // or true
}
```

**Number** (for thresholds, limits, percentages):
```typescript
[Feature.MAX_UPLOAD_SIZE_MB]: {
  numberValue: 10,
}
```

**String** (for configuration values):
```typescript
[Feature.DEFAULT_THEME]: {
  stringValue: 'light',
}
```

### 2. Use Feature Flag in Frontend

#### Basic Boolean Check

```tsx
import { useFeature } from '@web/common/useFeature';
import { Feature } from '@shared/features';

export const MyComponent: React.FC = () => {
  const { booleanValue: myFeatureEnabled } = useFeature(
    Feature.MY_NEW_FEATURE
  );

  if (!myFeatureEnabled) {
    return null; // Or show placeholder
  }

  return (
    <div>
      {/* Feature content */}
    </div>
  );
};
```

#### Conditional Rendering

```tsx
export const Dashboard: React.FC = () => {
  const { booleanValue: newDashboardEnabled } = useFeature(
    Feature.NEW_DASHBOARD
  );

  return (
    <div>
      {newDashboardEnabled ? (
        <NewDashboard />
      ) : (
        <OldDashboard />
      )}
    </div>
  );
};
```

#### In Routes

```tsx
// web/app/AppRoutes.tsx
import { useFeature } from '@web/common/useFeature';
import { Feature } from '@shared/features';

export const AppRoutes: React.FC = () => {
  const { booleanValue: myFeatureEnabled } = useFeature(
    Feature.MY_NEW_FEATURE
  );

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

#### Number Values

```tsx
const { numberValue: maxUploadSizeMB } = useFeature(
  Feature.MAX_UPLOAD_SIZE_MB
);

const maxUploadBytes = maxUploadSizeMB * 1024 * 1024;

// Use in validation
if (file.size > maxUploadBytes) {
  message.error(`File must be under ${maxUploadSizeMB}MB`);
}
```

#### String Values

```tsx
const { stringValue: theme } = useFeature(Feature.DEFAULT_THEME);

const themeConfig = theme === 'dark' ? darkTheme : lightTheme;
```

### 3. Use Feature Flag in Backend

Inject `FeaturesService` into your service or controller:

```typescript
import { FeaturesService } from '@backend/features/features.service';
import { Feature } from '@shared/features';
import { Injectable } from '@nestjs/common';

@Injectable()
export class MyService {
  constructor(
    private readonly featuresService: FeaturesService,
  ) {}

  async processData(organizationToken: OrganizationToken) {
    const isEnabled = await this.featuresService.booleanValue(
      Feature.MY_NEW_FEATURE,
      organizationToken,
    );

    if (!isEnabled) {
      throw new ForbiddenException('Feature not enabled');
    }

    // Process with new feature
  }
}
```

#### In Controllers

```typescript
@Controller('my-feature')
export class MyFeatureController {
  constructor(
    private readonly featuresService: FeaturesService,
  ) {}

  @Get()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async getData(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ) {
    const isEnabled = await this.featuresService.booleanValue(
      Feature.MY_NEW_FEATURE,
      currentUser.organizationToken,
    );

    if (!isEnabled) {
      throw new ForbiddenException('Feature not available');
    }

    // Return data
  }
}
```

#### Get All Feature Values

```typescript
const featureValue = await this.featuresService.getFeatureValueFor(
  Feature.MY_NEW_FEATURE,
  organizationToken,
);

// Returns: { booleanValue?: boolean, numberValue?: number, stringValue?: string }

if (featureValue.booleanValue) {
  // Do something
}
```

#### Check Number Values

```typescript
const maxItems = await this.featuresService.numberValue(
  Feature.MAX_ITEMS_PER_USER,
  organizationToken,
);

if (userItems.length >= maxItems) {
  throw new BadRequestException(`Maximum ${maxItems} items allowed`);
}
```

### 4. Create Override for Testing (Optional)

Feature overrides are stored in the database and can be created programmatically or through admin UI.

**Via Code** (for testing):
```typescript
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FeatureOverride } from '@backend/features/feature_override.entity';

@Injectable()
export class MyTestSetup {
  constructor(
    @InjectRepository(FeatureOverride)
    private readonly overrides: Repository<FeatureOverride>,
  ) {}

  async enableFeatureForOrg(organizationToken: OrganizationToken) {
    const override = this.overrides.create({
      token: FeatureOverride.generateToken(),
      feature: Feature.MY_NEW_FEATURE,
      entityToken: organizationToken,
      booleanValue: true,
    });

    await this.overrides.save(override);
  }
}
```

**Via Admin UI** (if implemented):
- Navigate to `/admin/features`
- Select organization
- Toggle feature on/off
- Save

### 5. Gradual Rollout Pattern

For gradual rollouts, you can:

**Approach 1: Manual per-organization enables**
```typescript
// Start with default: false
[Feature.MY_NEW_FEATURE]: { booleanValue: false }

// Manually enable for specific orgs via admin UI or code
// Once stable, flip default to true
```

**Approach 2: Percentage-based (requires custom logic)**
```typescript
// In service
const rolloutPercentage = await this.featuresService.numberValue(
  Feature.MY_NEW_FEATURE_ROLLOUT_PERCENT,
  organizationToken,
);

const orgHash = hashCode(organizationToken);
const isEnabled = (orgHash % 100) < rolloutPercentage;

// Gradually increase percentage: 0 -> 10 -> 50 -> 100
```

## Feature Flag Lifecycle

1. **Development**: Create flag with `booleanValue: false`
2. **Testing**: Enable for test organization only
3. **Beta**: Enable for select beta customers
4. **Rollout**: Gradually enable for more organizations
5. **General Availability**: Change default to `true`
6. **Cleanup** (later): Remove flag and related code once fully rolled out

## Testing

### Frontend Testing

1. **Start dev server:**
   ```bash
   npm run web
   npm run backend
   ```

2. **Test with flag disabled** (default):
   - Feature should not appear
   - Routes should not be accessible

3. **Enable for your org:**
   - Use admin UI or database override
   - Refresh page
   - Feature should now appear

4. **Test in different orgs:**
   - Switch organizations (if multi-org setup)
   - Verify flag behaves correctly per org

### Backend Testing

```typescript
// In test file
describe('MyService with feature flag', () => {
  let service: MyService;
  let featuresService: FeaturesService;

  beforeEach(() => {
    // Mock FeaturesService
    featuresService = {
      booleanValue: jest.fn(),
    } as any;

    service = new MyService(featuresService);
  });

  it('should work when feature enabled', async () => {
    (featuresService.booleanValue as jest.Mock).mockResolvedValue(true);

    const result = await service.processData('o_test123');

    expect(result).toBeDefined();
  });

  it('should throw when feature disabled', async () => {
    (featuresService.booleanValue as jest.Mock).mockResolvedValue(false);

    await expect(
      service.processData('o_test123')
    ).rejects.toThrow(ForbiddenException);
  });
});
```

## Common Patterns

### Feature Flag with Fallback UI

```tsx
const { booleanValue: newUIEnabled } = useFeature(Feature.NEW_UI);

return (
  <Column gap={16}>
    {newUIEnabled ? (
      <NewUserInterface />
    ) : (
      <>
        <OldUserInterface />
        <BetaBanner message="Try our new UI!" />
      </>
    )}
  </Column>
);
```

### Progressive Enhancement

```tsx
const { booleanValue: advancedFeaturesEnabled } = useFeature(
  Feature.ADVANCED_FEATURES
);

return (
  <Column gap={16}>
    <BasicFeatures />

    {advancedFeaturesEnabled && (
      <>
        <Divider />
        <AdvancedFeatures />
      </>
    )}
  </Column>
);
```

### Multiple Flags

```tsx
const { booleanValue: feature1 } = useFeature(Feature.FEATURE_1);
const { booleanValue: feature2 } = useFeature(Feature.FEATURE_2);

return (
  <div>
    {feature1 && <Feature1Component />}
    {feature2 && <Feature2Component />}
    {feature1 && feature2 && <CombinedComponent />}
  </div>
);
```

## Common Pitfalls

1. **Forgetting to define default**
   ```typescript
   // ❌ BAD - no default
   export enum Feature {
     MY_FEATURE = 'MY_FEATURE',
   }

   // ✅ GOOD - includes default
   export const featureDefaults: Record<Feature, IFeatureValue> = {
     [Feature.MY_FEATURE]: { booleanValue: false },
   };
   ```

2. **Not handling undefined values**
   ```tsx
   // ❌ BAD - numberValue might be undefined
   const max = numberValue;

   // ✅ GOOD - provide fallback
   const max = numberValue ?? 10;
   ```

3. **Using wrong value type**
   ```typescript
   // ❌ BAD - defined as boolean, reading as number
   const value = await this.featuresService.numberValue(Feature.MY_BOOLEAN_FEATURE);

   // ✅ GOOD - match definition
   const value = await this.featuresService.booleanValue(Feature.MY_BOOLEAN_FEATURE);
   ```

4. **Not checking backend and frontend**
   - Always gate both backend endpoints AND frontend UI
   - Backend check prevents API access
   - Frontend check hides UI

5. **Hardcoding organization tokens**
   ```typescript
   // ❌ BAD - hardcoded
   const isEnabled = await this.featuresService.booleanValue(
     Feature.MY_FEATURE,
     'o_hardcoded',
   );

   // ✅ GOOD - from context
   const isEnabled = await this.featuresService.booleanValue(
     Feature.MY_FEATURE,
     currentUser.organizationToken,
   );
   ```

## Complete Example

Adding a "Team Analytics" feature:

```typescript
// 1. shared/features.ts
export enum Feature {
  TEAM_ANALYTICS = 'TEAM_ANALYTICS',
}

export const featureDefaults: Record<Feature, IFeatureValue> = {
  [Feature.TEAM_ANALYTICS]: { booleanValue: false },
};

// 2. Backend service
@Injectable()
export class AnalyticsService {
  constructor(private readonly featuresService: FeaturesService) {}

  async getTeamAnalytics(
    organizationToken: OrganizationToken,
  ): Promise<ITeamAnalytics> {
    const isEnabled = await this.featuresService.booleanValue(
      Feature.TEAM_ANALYTICS,
      organizationToken,
    );

    if (!isEnabled) {
      throw new ForbiddenException('Team analytics not enabled');
    }

    return this.calculateAnalytics(organizationToken);
  }
}

// 3. Backend controller
@Controller('analytics')
export class AnalyticsController {
  @Get('team')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async getTeamAnalytics(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<{ analytics: ITeamAnalytics }> {
    const analytics = await this.analyticsService.getTeamAnalytics(
      currentUser.organizationToken,
    );
    return { analytics };
  }
}

// 4. Frontend page
export const TeamAnalyticsPage: React.FC = () => {
  const { booleanValue: analyticsEnabled } = useFeature(
    Feature.TEAM_ANALYTICS
  );

  if (!analyticsEnabled) {
    return (
      <PageContent>
        <Alert
          message="Feature Not Available"
          description="Team analytics is not enabled for your organization."
          type="info"
        />
      </PageContent>
    );
  }

  return (
    <PageContent>
      <PageHeader title="Team Analytics" />
      <TeamAnalyticsDashboard />
    </PageContent>
  );
};

// 5. Add route
{analyticsEnabled && (
  <Route
    path="analytics/team"
    element={<RolesRouteGuard roles={CUSTOMER_ADMIN_ROLES} />}
  >
    <Route index element={<TeamAnalyticsPage />} />
  </Route>
)}
```

## Related Guides

- [Adding Pages](./adding-pages.md) - Feature-flagged routes
- [Adding Components](./adding-components.md) - Conditional component rendering
- [Authentication & Authorization](./authentication-authorization.md) - Combining with role checks

## Real Examples in Codebase

- Boolean flags: `Feature.REVIEW_CYCLES_ENABLED`, `Feature.GITHUB_ENABLED`
- Number flags: Used for limits and thresholds
- String flags: Used for configuration values
- Service usage: `backend/features/features.service.ts`
- Frontend hook: `web/common/useFeature.ts`
