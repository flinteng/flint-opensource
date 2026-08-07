# Authentication & Authorization

This guide covers how to secure pages and API endpoints in Flint using role-based access control.

## Overview

Flint uses:
- **Session-based authentication** - Users log in and receive a session cookie
- **Role-based authorization** - Different user roles have different permissions
- **Guards** - NestJS guards protect backend endpoints
- **Route guards** - React components protect frontend routes

## Prerequisites

- Understanding of NestJS guards and decorators
- Basic React and React Router knowledge
- Familiarity with the Flint user role system

## User Roles

```typescript
// From @shared/types
export enum UserRole {
  SUPER = 'SUPER',              // Flint internal super admin
  OPERATIONS = 'OPERATIONS',    // Flint internal operations
  ADMIN = 'ADMIN',              // Customer admin
  HR_ADMIN = 'HR_ADMIN',        // Customer HR admin
  HRBP = 'HRBP',                // Customer HR business partner
  ENROLLED = 'ENROLLED',        // Customer enrolled user
  EMPLOYEE = 'EMPLOYEE',        // Customer employee
  INACTIVE = 'INACTIVE',        // Inactive user
  DELETED = 'DELETED',          // Deleted user
}

// Role groups
export const CUSTOMER_USER_ROLES = [
  ADMIN,
  ENROLLED,
  EMPLOYEE,
  HR_ADMIN,
  HRBP,
];

export const CUSTOMER_ADMIN_ROLES = [ADMIN, HR_ADMIN];

export const FLINT_INTERNAL_USER_ROLES = [SUPER, OPERATIONS];

export const FULL_ADMIN_ROLES = [HR_ADMIN, SUPER, OPERATIONS];
```

## Backend Authorization

### Protect Controller Endpoints

```typescript
import {
  Controller,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { CUSTOMER_USER_ROLES, CUSTOMER_ADMIN_ROLES } from '@shared/types';

@Controller('my-feature')
export class MyFeatureController {
  // All authenticated customer users
  @Get()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async list(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<{ items: IMyFeature[] }> {
    // currentUser is guaranteed to be authenticated
    return this.service.findAll(currentUser.organizationToken);
  }

  // Admin only
  @Post('admin-action')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async adminAction(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<void> {
    // Only admins can call this
    await this.service.performAdminAction(currentUser);
  }

  // Specific roles
  @Get('hr-report')
  @UseGuards(RolesGuard)
  @Roles(UserRole.HR_ADMIN, UserRole.HRBP)
  async hrReport(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<{ report: IReport }> {
    return this.service.generateHRReport(currentUser.organizationToken);
  }
}
```

**Key Components:**
- `@UseGuards(RolesGuard)` - Enable role checking
- `@Roles(...roles)` - Specify which roles can access
- `@CurrentUser()` - Inject authenticated user

### User Decorators

**`@CurrentUser()` - Any authenticated user:**
```typescript
@Get()
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES)
async getData(
  @CurrentUser() currentUser: ISessionUserSnapshot,
) {
  // currentUser could be any role in CUSTOMER_USER_ROLES
}
```

**`@CustomerUser()` - Only customer users (not super/ops):**
```typescript
import { CustomerUser } from '@backend/auth/customer-user.decorator';

@Get()
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES)
async getData(
  @CustomerUser() currentUser: ICustomerUserSnapshot,
) {
  // currentUser is guaranteed to be a customer user
  // (not SUPER or OPERATIONS)
}
```

**`@ImpersonatorUser()` - Get impersonator if impersonating:**
```typescript
import { ImpersonatorUser } from '@backend/auth/impersonator-user.decorator';

@Get()
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES)
async getData(
  @CurrentUser() currentUser: ICustomerUserSnapshot,
  @ImpersonatorUser() impersonator?: IUser,
) {
  if (impersonator) {
    // Log who is impersonating
    console.log(`${impersonator.displayName} impersonating ${currentUser.displayName}`);
  }
}
```

### Service-Level Authorization

Use `AccessService` for resource-level permissions:

```typescript
import { AccessService } from '@backend/access/access.service';
import { Injectable, ForbiddenException } from '@nestjs/common';

@Injectable()
export class MyFeatureService {
  constructor(
    private readonly accessService: AccessService,
  ) {}

  async getResource(
    resourceToken: string,
    currentUserToken: UserToken,
  ): Promise<IResource> {
    // Throws ForbiddenException if no access
    await this.accessService.assertUserReadAccess(
      resourceToken,
      currentUserToken,
    );

    return this.loadResource(resourceToken);
  }

  async updateResource(
    resourceToken: string,
    currentUserToken: UserToken,
    update: UpdateRequest,
  ): Promise<IResource> {
    // Check write access
    await this.accessService.assertUserWriteAccess(
      resourceToken,
      currentUserToken,
    );

    return this.updateResourceInternal(resourceToken, update);
  }
}
```

**AccessService Methods:**
- `assertUserReadAccess(resourceToken, userToken)` - Throws if no read access
- `assertUserWriteAccess(resourceToken, userToken)` - Throws if no write access
- `canUserRead(resourceToken, userToken)` - Returns boolean
- `canUserWrite(resourceToken, userToken)` - Returns boolean

### Manual Role Checks

```typescript
import { ForbiddenException } from '@nestjs/common';
import { CUSTOMER_ADMIN_ROLES } from '@shared/types';

async myMethod(currentUser: ICustomerUserSnapshot) {
  if (!CUSTOMER_ADMIN_ROLES.includes(currentUser.role)) {
    throw new ForbiddenException('Admin access required');
  }

  // Perform admin action
}
```

### Check Organization Membership

```typescript
async myMethod(
  currentUser: ICustomerUserSnapshot,
  resourceOrganizationToken: OrganizationToken,
) {
  if (currentUser.organizationToken !== resourceOrganizationToken) {
    throw new ForbiddenException('Access denied');
  }

  // Proceed
}
```

## Frontend Authorization

### Protect Routes

```tsx
// web/app/AppRoutes.tsx
import { Route } from 'react-router-dom';
import { RolesRouteGuard } from '@web/auth/RolesRouteGuard';
import { CUSTOMER_USER_ROLES, CUSTOMER_ADMIN_ROLES } from '@shared/types';

// All authenticated users
<Route
  path="my-feature"
  element={<RolesRouteGuard roles={CUSTOMER_USER_ROLES} />}
>
  <Route index element={<MyFeaturePage />} />
</Route>

// Admin only
<Route
  path="admin"
  element={<RolesRouteGuard roles={CUSTOMER_ADMIN_ROLES} />}
>
  <Route index element={<AdminPage />} />
</Route>

// Specific roles
<Route
  path="hr"
  element={
    <RolesRouteGuard roles={[UserRole.HR_ADMIN, UserRole.HRBP]} />
  }
>
  <Route index element={<HRPage />} />
</Route>
```

**What RolesRouteGuard does:**
1. Checks if user is authenticated
2. Checks if user has required role
3. Redirects to `/auth/login` if not authenticated
4. Shows 403 error if wrong role

### Get Current User

```tsx
import { useAuth } from '@web/auth/useAuth';

export const MyComponent: React.FC = () => {
  const {
    user,              // Current user object
    organization,      // Current organization
    isLoggedIn,        // Boolean: is user logged in
    isLoading,         // Boolean: auth loading
    isAdmin,           // Boolean: is admin role
    managesPeople,     // Boolean: manages other users
    isImpersonating,   // Boolean: currently impersonating
  } = useAuth();

  if (!user) {
    return <div>Please log in</div>;
  }

  return (
    <div>
      <h1>Hello, {user.displayName}!</h1>
      {isAdmin && <AdminPanel />}
    </div>
  );
};
```

### Conditional Rendering by Role

```tsx
import { useAuth } from '@web/auth/useAuth';
import { CUSTOMER_ADMIN_ROLES } from '@shared/types';

export const MyPage: React.FC = () => {
  const { user, isAdmin } = useAuth();

  return (
    <Column gap={16}>
      {/* All authenticated users */}
      <PublicContent />

      {/* Admin only */}
      {isAdmin && <AdminContent />}

      {/* Specific roles */}
      {CUSTOMER_ADMIN_ROLES.includes(user.role) && (
        <AdminActions />
      )}

      {/* Check manages people */}
      {managesPeople && <ManagerDashboard />}
    </Column>
  );
};
```

### Manual Route Protection

```tsx
import { useAuth } from '@web/auth/useAuth';
import { Navigate } from 'react-router-dom';
import { CUSTOMER_ADMIN_ROLES } from '@shared/types';

export const AdminPage: React.FC = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <Spin />;
  }

  if (!user || !CUSTOMER_ADMIN_ROLES.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <AdminContent />;
};
```

## Common Patterns

### Resource Ownership Check

```typescript
// Backend service
async deleteGoal(
  goalToken: GoalToken,
  currentUser: ICustomerUserSnapshot,
): Promise<void> {
  const goal = await this.findOne(goalToken);

  // Check if user owns the resource
  if (goal.userToken !== currentUser.token) {
    // Admins can delete any goal
    if (!CUSTOMER_ADMIN_ROLES.includes(currentUser.role)) {
      throw new ForbiddenException('Cannot delete goal you do not own');
    }
  }

  await this.goals.softRemove(goal);
}
```

### Manager Access Check

```typescript
import { TeamService } from '@backend/team/team.service';

constructor(private readonly teamService: TeamService) {}

async getTeamReport(
  userToken: UserToken,
  currentUser: ICustomerUserSnapshot,
) {
  // Check if current user manages the target user
  const isManager = await this.teamService.isManager(
    currentUser.token,
    userToken,
  );

  if (!isManager && currentUser.token !== userToken) {
    throw new ForbiddenException('Access denied');
  }

  return this.generateReport(userToken);
}
```

### Public Endpoints (No Auth)

```typescript
// Controller without guards - public endpoint
@Controller('public')
export class PublicController {
  @Get('health')
  health(): { status: string } {
    return { status: 'ok' };
  }

  @Get('login-page-data')
  loginPageData(): { features: string[] } {
    return { features: ['sso', 'email'] };
  }
}
```

### Optional Authentication

```typescript
@Controller('content')
export class ContentController {
  @Get(':slug')
  async getContent(
    @Param('slug') slug: string,
    @CurrentUser() currentUser?: ISessionUserSnapshot,
  ): Promise<{ content: IContent }> {
    // Public content for everyone
    const content = await this.service.getPublicContent(slug);

    // Premium content for authenticated users
    if (currentUser) {
      content.premium = await this.service.getPremiumContent(slug);
    }

    return { content };
  }
}
```

## Testing Authorization

### Test Protected Endpoint

```typescript
// Test without authentication (should fail)
it('should reject unauthenticated requests', async () => {
  await request(app.getHttpServer())
    .get('/api/my-feature')
    .expect(401);
});

// Test with wrong role (should fail)
it('should reject non-admin users', async () => {
  const userSession = createSession({ role: UserRole.EMPLOYEE });

  await request(app.getHttpServer())
    .get('/api/my-feature/admin-action')
    .set('Cookie', userSession)
    .expect(403);
});

// Test with correct role (should succeed)
it('should allow admin users', async () => {
  const adminSession = createSession({ role: UserRole.ADMIN });

  await request(app.getHttpServer())
    .get('/api/my-feature/admin-action')
    .set('Cookie', adminSession)
    .expect(200);
});
```

### Test in Frontend

```tsx
// Test authenticated user sees content
const { user } = useAuth();
expect(screen.getByText('My Content')).toBeInTheDocument();

// Test admin sees admin content
const { isAdmin } = useAuth();
if (isAdmin) {
  expect(screen.getByText('Admin Panel')).toBeInTheDocument();
}
```

## Common Pitfalls

1. **Forgetting guards on controllers**
   ```typescript
   // ❌ BAD - no guards, anyone can access
   @Get()
   async getData() { }

   // ✅ GOOD
   @Get()
   @UseGuards(RolesGuard)
   @Roles(...CUSTOMER_USER_ROLES)
   async getData(@CurrentUser() user) { }
   ```

2. **Not checking backend AND frontend**
   - Always protect both backend endpoint and frontend route
   - Frontend hiding is for UX, backend protection is for security

3. **Using wrong user decorator**
   ```typescript
   // ❌ BAD - might be undefined
   @Get()
   async getData(@CurrentUser() user: ICustomerUserSnapshot) {
     // user could be undefined if no guard!
   }

   // ✅ GOOD - guard ensures user exists
   @Get()
   @UseGuards(RolesGuard)
   @Roles(...CUSTOMER_USER_ROLES)
   async getData(@CurrentUser() user: ICustomerUserSnapshot) {
     // user is guaranteed to exist
   }
   ```

4. **Not checking organization membership**
   ```typescript
   // ❌ BAD - user from org A can access org B's data
   async getData(resourceToken: string) {
     return this.repo.findOne({ where: { token: resourceToken } });
   }

   // ✅ GOOD - check organization
   async getData(
     resourceToken: string,
     currentUser: ICustomerUserSnapshot,
   ) {
     const resource = await this.repo.findOne({
       where: {
         token: resourceToken,
         organizationToken: currentUser.organizationToken,
       },
     });
   }
   ```

5. **Hardcoding role checks**
   ```typescript
   // ❌ BAD - hardcoded string
   if (user.role === 'ADMIN') { }

   // ✅ GOOD - use enum
   if (user.role === UserRole.ADMIN) { }

   // ✅ BETTER - use role groups
   if (CUSTOMER_ADMIN_ROLES.includes(user.role)) { }
   ```

## Complete Example

Full authentication/authorization flow:

```typescript
// 1. Backend controller
@Controller('reports')
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly accessService: AccessService,
  ) {}

  @Get(':reportToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async getReport(
    @Param('reportToken') reportToken: ReportToken,
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<{ report: IReport }> {
    // Check access at service level
    const report = await this.reportsService.getReport(
      reportToken,
      currentUser,
    );
    return { report };
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async createReport(
    @Body() request: CreateReportRequest,
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<IReport> {
    return this.reportsService.createReport(request, currentUser);
  }
}

// 2. Backend service
@Injectable()
export class ReportsService {
  constructor(
    private readonly accessService: AccessService,
    @InjectRepository(Report) private readonly reports: Repository<Report>,
  ) {}

  async getReport(
    reportToken: ReportToken,
    currentUser: ICustomerUserSnapshot,
  ): Promise<IReport> {
    // Check read access
    await this.accessService.assertUserReadAccess(
      reportToken,
      currentUser.token,
    );

    const report = await this.reports.findOne({
      where: {
        token: reportToken,
        organizationToken: currentUser.organizationToken,
      },
    });

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    return report;
  }
}

// 3. Frontend route protection
<Route
  path="reports"
  element={<RolesRouteGuard roles={CUSTOMER_USER_ROLES} />}
>
  <Route index element={<ReportsListPage />} />
  <Route path="new" element={<CreateReportPage />} />
  <Route path=":reportToken" element={<ReportDetailPage />} />
</Route>

// 4. Frontend component
export const CreateReportPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  // Redirect non-admins
  if (!isAdmin) {
    return <Navigate to="/reports" replace />;
  }

  const handleCreate = async (data: CreateReportRequest) => {
    try {
      const report = await createReport(data);
      message.success('Report created!');
      navigate(`/reports/${report.token}`);
    } catch (error) {
      message.error('Failed to create report');
    }
  };

  return <ReportForm onSubmit={handleCreate} />;
};
```

## Related Guides

- [Adding Pages](./adding-pages.md) - Protecting routes with RolesRouteGuard
- [Exposing APIs](./exposing-apis.md) - Adding guards to controllers
- [Adding Entities](./adding-entities.md) - Multi-tenant entity patterns

## Real Examples in Codebase

- Controller with guards: `backend/goals/goals.controller.ts`
- Service-level checks: `backend/access/access.service.ts`
- Route guards: `web/app/AppRoutes.tsx`
- Auth context: `web/auth/useAuth.tsx`
- Role definitions: `shared/types.ts`
