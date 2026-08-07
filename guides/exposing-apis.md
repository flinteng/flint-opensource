# Exposing APIs

This guide covers how to create new API endpoints with NestJS controllers and automatically generate TypeScript client functions for use in the frontend.

## Overview

The Flint API workflow:
1. Create controller with decorated methods
2. Run client generation script
3. Use generated client functions in frontend

Client generation automatically creates:
- TypeScript functions for each endpoint
- React hooks for GET endpoints (using SWR)
- Type-safe parameter handling

## Prerequisites

- Understanding of NestJS controllers
- Basic REST API concepts
- TypeScript knowledge

## Step-by-Step Guide

### Step 1: Create Controller

```typescript
// backend/my-feature/my-feature.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { ParseTokenPipe } from '@backend/common/generateToken';
import { CUSTOMER_USER_ROLES } from '@shared/types';
import {
  CreateMyFeatureRequest,
  IMyFeature,
  MyFeatureToken,
  UpdateMyFeatureRequest,
} from '@shared/my-feature';
import { MyFeatureService } from './my-feature.service';

@Controller('my-feature')
export class MyFeatureController {
  constructor(
    private readonly myFeatureService: MyFeatureService,
  ) {}

  // GET /api/my-feature
  @Get()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async list(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<{ items: IMyFeature[] }> {
    const items = await this.myFeatureService.findAll(
      currentUser.organizationToken,
    );
    return { items };
  }

  // GET /api/my-feature/:token
  @Get(':token')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async findOne(
    @Param('token', ParseTokenPipe) token: MyFeatureToken,
  ): Promise<{ item: IMyFeature }> {
    const item = await this.myFeatureService.findOne(token);
    return { item };
  }

  // POST /api/my-feature
  @Post()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async create(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Body() request: CreateMyFeatureRequest,
  ): Promise<IMyFeature> {
    return this.myFeatureService.create(currentUser, request);
  }

  // PUT /api/my-feature/:token
  @Put(':token')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async update(
    @Param('token', ParseTokenPipe) token: MyFeatureToken,
    @Body() request: UpdateMyFeatureRequest,
  ): Promise<IMyFeature> {
    return this.myFeatureService.update(token, request);
  }

  // DELETE /api/my-feature/:token
  @Delete(':token')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async delete(
    @Param('token', ParseTokenPipe) token: MyFeatureToken,
  ): Promise<void> {
    await this.myFeatureService.delete(token);
  }
}
```

### Step 2: Run Client Generation

```bash
npm run client-gen
```

This scans all `**/*.controller.ts` files and generates client functions.

### Step 3: Generated Client

```typescript
// client/MyFeatureClient.ts (auto-generated)

// GET endpoints generate both hook and direct function
export function useList() {
  const url = '/api/my-feature';
  return useApi<{ items: IMyFeature[] }>(url);
}

export function list() {
  return get<{ items: IMyFeature[] }>('/api/my-feature');
}

export function useFindOne(token: MyFeatureToken) {
  const url = `/api/my-feature/${token}`;
  return useApi<{ item: IMyFeature }>(url);
}

export function findOne(token: MyFeatureToken) {
  return get<{ item: IMyFeature }>(`/api/my-feature/${token}`);
}

// POST/PUT/DELETE generate only direct functions
export function create(request: CreateMyFeatureRequest) {
  return post<CreateMyFeatureRequest, IMyFeature>(
    '/api/my-feature',
    request,
  );
}

export function update(
  token: MyFeatureToken,
  request: UpdateMyFeatureRequest,
) {
  return put<UpdateMyFeatureRequest, IMyFeature>(
    `/api/my-feature/${token}`,
    request,
  );
}

export function deleteMyFeature(token: MyFeatureToken) {
  return del<void>(`/api/my-feature/${token}`);
}
```

### Step 4: Use in Frontend

#### Using Hooks (GET endpoints)

```tsx
import { useList, useFindOne } from '@client/MyFeatureClient';
import { Spin, message } from 'antd';

export const MyFeatureList: React.FC = () => {
  const { data, isLoading, error, mutate } = useList();

  if (isLoading) return <Spin />;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <Column gap={16}>
      <Button onClick={() => mutate()}>Refresh</Button>

      {data.items.map(item => (
        <MyFeatureCard key={item.token} item={item} />
      ))}
    </Column>
  );
};

export const MyFeatureDetail: React.FC<{ token: MyFeatureToken }> = ({
  token,
}) => {
  const { data, isLoading } = useFindOne(token);

  if (isLoading) return <Spin />;

  return <div>{data.item.title}</div>;
};
```

**Hook Returns:**
- `data` - Response data (typed)
- `isLoading` - Loading state
- `error` - Error object if request failed
- `mutate()` - Function to refetch data

#### Using Direct Calls (POST/PUT/DELETE)

```tsx
import { create, update, deleteMyFeature } from '@client/MyFeatureClient';
import { CreateMyFeatureRequest } from '@shared/my-feature';
import { message } from 'antd';

export const MyFeatureForm: React.FC = () => {
  const [title, setTitle] = useState('');
  const { mutate } = useList(); // Get mutate from list hook

  const handleCreate = async () => {
    try {
      const request: CreateMyFeatureRequest = { title };
      const newItem = await create(request);
      message.success('Created!');
      mutate(); // Refresh list
    } catch (error) {
      message.error('Failed to create');
    }
  };

  const handleUpdate = async (token: MyFeatureToken) => {
    try {
      await update(token, { title: 'Updated' });
      message.success('Updated!');
      mutate();
    } catch (error) {
      message.error('Failed to update');
    }
  };

  const handleDelete = async (token: MyFeatureToken) => {
    try {
      await deleteMyFeature(token);
      message.success('Deleted!');
      mutate();
    } catch (error) {
      message.error('Failed to delete');
    }
  };

  return (
    <Column gap={16}>
      <Input value={title} onChange={(e) => setTitle(e.target.value)} />
      <Button onClick={handleCreate}>Create</Button>
    </Column>
  );
};
```

## Controller Patterns

### Query Parameters

```typescript
@Controller('my-feature')
export class MyFeatureController {
  @Get()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async list(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Query('status') status?: string,
    @Query('limit') limit?: number,
  ): Promise<{ items: IMyFeature[] }> {
    return this.myFeatureService.findAll(
      currentUser.organizationToken,
      status,
      limit,
    );
  }
}

// Generated client:
export function useList(status?: string, limit?: number) {
  const url = stringifyUrl({
    url: '/api/my-feature',
    query: { status, limit },
  });
  return useApi<{ items: IMyFeature[] }>(url);
}

// Usage:
const { data } = useList('active', 10);
```

### Path Parameters

```typescript
@Get(':featureToken/items/:itemToken')
async getItem(
  @Param('featureToken', ParseTokenPipe) featureToken: MyFeatureToken,
  @Param('itemToken', ParseTokenPipe) itemToken: ItemToken,
): Promise<{ item: IItem }> {
  return this.service.getItem(featureToken, itemToken);
}

// Generated client:
export function useGetItem(
  featureToken: MyFeatureToken,
  itemToken: ItemToken,
) {
  return useApi<{ item: IItem }>(
    `/api/my-feature/${featureToken}/items/${itemToken}`,
  );
}
```

### Request Body

```typescript
@Post()
async create(
  @Body() request: CreateMyFeatureRequest,
  @CurrentUser() currentUser: ICustomerUserSnapshot,
): Promise<IMyFeature> {
  return this.service.create(currentUser, request);
}

// Generated client:
export function create(request: CreateMyFeatureRequest) {
  return post<CreateMyFeatureRequest, IMyFeature>(
    '/api/my-feature',
    request,
  );
}
```

### Response Types

**Object Response:**
```typescript
// Return single object
@Get(':token')
async findOne(
  @Param('token') token: MyFeatureToken,
): Promise<{ item: IMyFeature }> {
  return { item: await this.service.findOne(token) };
}
```

**Array Response:**
```typescript
// Return array
@Get()
async list(): Promise<{ items: IMyFeature[] }> {
  return { items: await this.service.findAll() };
}
```

**Direct Entity:**
```typescript
// Return entity directly (POST/PUT)
@Post()
async create(@Body() request: CreateRequest): Promise<IMyFeature> {
  return this.service.create(request);
}
```

**No Content:**
```typescript
// Return void (DELETE)
@Delete(':token')
async delete(@Param('token') token: MyFeatureToken): Promise<void> {
  await this.service.delete(token);
}
```

## Advanced Patterns

### Pagination

```typescript
// Controller
@Get()
async list(
  @Query('page') page: number = 1,
  @Query('limit') limit: number = 20,
): Promise<{
  items: IMyFeature[];
  total: number;
  page: number;
  limit: number;
}> {
  const [items, total] = await this.service.findAndCount(page, limit);
  return { items, total, page, limit };
}

// Service
async findAndCount(
  page: number,
  limit: number,
): Promise<[IMyFeature[], number]> {
  return this.myFeatures.findAndCount({
    skip: (page - 1) * limit,
    take: limit,
    order: { createdDate: 'DESC' },
  });
}

// Frontend
const { data } = useList(currentPage, 20);
```

### File Upload

```typescript
import {
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

@Post('upload')
@UseInterceptors(FileInterceptor('file'))
async uploadFile(
  @UploadedFile() file: Express.Multer.File,
  @CurrentUser() currentUser: ICustomerUserSnapshot,
): Promise<{ url: string }> {
  const url = await this.service.uploadFile(file, currentUser);
  return { url };
}

// Frontend
const handleUpload = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/my-feature/upload', {
    method: 'POST',
    body: formData,
    credentials: 'include',
  });

  const data = await response.json();
  return data.url;
};
```

### Bulk Operations

```typescript
@Post('bulk')
async bulkCreate(
  @Body() requests: CreateMyFeatureRequest[],
  @CurrentUser() currentUser: ICustomerUserSnapshot,
): Promise<{ items: IMyFeature[] }> {
  const items = await Promise.all(
    requests.map(req => this.service.create(currentUser, req)),
  );
  return { items };
}
```

### Webhooks

```typescript
@Post('webhook')
async webhook(
  @Body() payload: WebhookPayload,
  @Headers('x-signature') signature: string,
): Promise<{ success: boolean }> {
  // Verify signature
  if (!this.verifySignature(payload, signature)) {
    throw new UnauthorizedException('Invalid signature');
  }

  await this.service.processWebhook(payload);
  return { success: true };
}
```

## Skip Client Generation

If an endpoint shouldn't generate a client (internal/webhook endpoints):

```typescript
import { NoClientGeneration } from '@backend/common/client_generation';

@Post('internal-only')
@NoClientGeneration()
async internalEndpoint(): Promise<void> {
  // This won't generate a client function
}
```

## Error Handling

### Backend Exceptions

```typescript
import {
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

@Get(':token')
async findOne(@Param('token') token: MyFeatureToken) {
  const item = await this.service.findOne(token);

  if (!item) {
    throw new NotFoundException(`Item ${token} not found`);
  }

  if (!this.canAccess(item)) {
    throw new ForbiddenException('Access denied');
  }

  return { item };
}
```

### Frontend Error Handling

```tsx
// Hook automatically exposes error
const { data, error, isLoading } = useList();

if (error) {
  return <div>Error: {error.message}</div>;
}

// Direct call with try/catch
try {
  await create(request);
  message.success('Created!');
} catch (error) {
  if (error.response?.status === 403) {
    message.error('Access denied');
  } else {
    message.error('Failed to create');
  }
}
```

## Testing

### Test Controller

```bash
# Start test backend
npm run backend:testing

# Run API tests
npm run backend:test
```

### Test Endpoint with curl

```bash
# GET request
curl http://localhost:8080/api/my-feature \
  -H "Cookie: connect.sid=YOUR_SESSION_ID"

# POST request
curl http://localhost:8080/api/my-feature \
  -X POST \
  -H "Content-Type: application/json" \
  -H "Cookie: connect.sid=YOUR_SESSION_ID" \
  -d '{"title":"Test"}'
```

### Integration Test

```typescript
// backend/my-feature/my-feature.controller.test.ts
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { INestApplication } from '@nestjs/common';

describe('MyFeatureController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/api/my-feature (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/my-feature')
      .expect(200)
      .expect(res => {
        expect(res.body).toHaveProperty('items');
        expect(Array.isArray(res.body.items)).toBe(true);
      });
  });

  it('/api/my-feature (POST)', () => {
    return request(app.getHttpServer())
      .post('/api/my-feature')
      .send({ title: 'Test' })
      .expect(201)
      .expect(res => {
        expect(res.body).toHaveProperty('token');
        expect(res.body.title).toBe('Test');
      });
  });
});
```

## Common Pitfalls

1. **Missing return types on GET endpoints**
   ```typescript
   // ❌ BAD - no return type
   @Get()
   async list() {
     return { items: [] };
   }

   // ✅ GOOD
   @Get()
   async list(): Promise<{ items: IMyFeature[] }> {
     return { items: [] };
   }
   ```

2. **Not running client-gen after changes**
   ```bash
   # Always run after controller changes
   npm run client-gen
   ```

3. **Using @CurrentUser() in params**
   ```typescript
   // ❌ BAD - client generator includes this param
   @Get()
   list(@CurrentUser() user): Promise<T> { }

   // ✅ GOOD - strips @CurrentUser() from client
   // (client-gen is smart enough to skip it)
   ```

4. **Forgetting authentication guards**
   ```typescript
   // ❌ BAD - no auth
   @Get()
   list() { }

   // ✅ GOOD
   @Get()
   @UseGuards(RolesGuard)
   @Roles(...CUSTOMER_USER_ROLES)
   list(@CurrentUser() currentUser) { }
   ```

5. **Not calling mutate() after mutations**
   ```tsx
   // ❌ BAD - data not refreshed
   await create(request);

   // ✅ GOOD - refresh list
   await create(request);
   mutate();
   ```

## Complete Example

See [Adding Entities](./adding-entities.md) for a complete example including entity, service, controller, and frontend usage.

## Related Guides

- [Adding Entities](./adding-entities.md) - Creating the backend entity and service
- [Authentication & Authorization](./authentication-authorization.md) - Securing endpoints
- [Adding Components](./adding-components.md) - Building UI that consumes APIs

## Real Examples in Codebase

- Simple CRUD: `backend/goals/goals.controller.ts`
- With query params: `backend/feedback/feedback.controller.ts`
- Complex operations: `backend/review-cycles/review-cycles.controller.ts`
- Generated clients: `client/GoalsClient.ts`, `client/FeedbackClient.ts`
