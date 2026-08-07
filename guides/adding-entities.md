# Adding Entities

This guide covers the complete workflow for adding a new database entity (table) to Flint, from shared types through to database migration.

## Overview

Adding an entity involves:
1. Define shared types and interfaces
2. Create TypeORM entity
3. Create service for business logic
4. Create controller for API endpoints
5. Create and register module
6. Generate database migration
7. Generate TypeScript client
8. Use in frontend

## Prerequisites

- Understanding of TypeScript and TypeORM
- Familiarity with NestJS modules
- Basic SQL knowledge (for migrations)

## Complete Workflow

### Step 1: Define Shared Types

Create or edit a file in `shared/` for your entity types:

```typescript
// shared/my-feature.ts
import { OrganizationToken, UserToken } from './types';

// Token type (branded string)
export type MyFeatureToken = `mf_${string}`;

// Interface matching database entity
export interface IMyFeature {
  token: MyFeatureToken;
  title: string;
  description?: string;
  userToken: UserToken;
  organizationToken: OrganizationToken;
  createdDate: Date;
  updatedDate: Date;
  deletedDate?: Date;
}

// Type guard
export function isMyFeatureToken(
  token: string | undefined
): token is MyFeatureToken {
  return !!token?.startsWith('mf_');
}

// Request/Response DTOs
export interface CreateMyFeatureRequest {
  title: string;
  description?: string;
}

export interface UpdateMyFeatureRequest {
  title?: string;
  description?: string;
}
```

**Key Points:**
- Token type follows pattern: `PREFIX_${string}` (e.g., `mf_` for MyFeature)
- Interface includes all database columns
- Always include: `createdDate`, `updatedDate`, optional `deletedDate`
- Add `userToken` and `organizationToken` for multi-tenancy
- Create type guards for token validation
- Define request/response DTOs

### Step 2: Create TypeORM Entity

```typescript
// backend/my-feature/my-feature.entity.ts
import { generateToken } from '@backend/common/generateToken';
import { isToken } from '@shared/isToken';
import { IMyFeature, MyFeatureToken } from '@shared/my-feature';
import { IUser, OrganizationToken, UserToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '@backend/users/user.entity';

@Entity()
export class MyFeature implements IMyFeature {
  @PrimaryColumn()
  token: MyFeatureToken;

  @Column()
  title: string;

  @Column({ nullable: true })
  description?: string;

  @Column()
  userToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userToken' })
  user?: IUser;

  @Column()
  organizationToken: OrganizationToken;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  // Static helpers
  static generateToken = generateToken<MyFeatureToken>('mf_');
  static isToken = isToken<MyFeatureToken>('mf_');
}
```

**Entity Decorators:**
- `@Entity()` - Marks class as entity
- `@PrimaryColumn()` - Primary key (use token)
- `@Column()` - Regular column (add `nullable: true` for optional)
- `@CreateDateColumn()` - Auto-set on insert
- `@UpdateDateColumn()` - Auto-update on save
- `@DeleteDateColumn()` - Soft delete support

**Relations:**
- `@ManyToOne()` - Many features → One user
- `@OneToMany()` - One user → Many features
- `@ManyToMany()` - Many-to-many with join table
- Always use `@JoinColumn()` on @ManyToOne side

**Token Helpers:**
- `generateToken<T>('prefix_')` - Creates new tokens
- `isToken<T>('prefix_')` - Validates token format

### Step 3: Create Service

```typescript
// backend/my-feature/my-feature.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateMyFeatureRequest,
  IMyFeature,
  MyFeatureToken,
  UpdateMyFeatureRequest,
} from '@shared/my-feature';
import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { MyFeature } from './my-feature.entity';

@Injectable()
export class MyFeatureService {
  constructor(
    @InjectRepository(MyFeature)
    private readonly myFeatures: Repository<MyFeature>,
  ) {}

  async create(
    currentUser: ICustomerUserSnapshot,
    request: CreateMyFeatureRequest,
  ): Promise<IMyFeature> {
    const myFeature = this.myFeatures.create({
      token: MyFeature.generateToken(),
      title: request.title,
      description: request.description,
      userToken: currentUser.token,
      organizationToken: currentUser.organizationToken,
    });

    await this.myFeatures.save(myFeature);
    return myFeature;
  }

  async findOne(token: MyFeatureToken): Promise<IMyFeature> {
    const myFeature = await this.myFeatures.findOne({
      where: { token },
    });

    if (!myFeature) {
      throw new NotFoundException(`MyFeature ${token} not found`);
    }

    return myFeature;
  }

  async findAll(
    organizationToken: OrganizationToken,
  ): Promise<IMyFeature[]> {
    return this.myFeatures.find({
      where: { organizationToken },
      order: { createdDate: 'DESC' },
    });
  }

  async update(
    token: MyFeatureToken,
    request: UpdateMyFeatureRequest,
  ): Promise<IMyFeature> {
    const myFeature = await this.findOne(token);

    if (request.title !== undefined) {
      myFeature.title = request.title;
    }
    if (request.description !== undefined) {
      myFeature.description = request.description;
    }

    await this.myFeatures.save(myFeature);
    return myFeature;
  }

  async delete(token: MyFeatureToken): Promise<void> {
    const myFeature = await this.findOne(token);
    await this.myFeatures.softRemove(myFeature);
  }
}
```

**Service Best Practices:**
- Inject repository with `@InjectRepository(Entity)`
- Use `create()` + `save()` for inserts
- Use `findOne()`, `find()` for queries
- Use `softRemove()` for soft deletes
- Throw `NotFoundException` when entity not found
- Always filter by `organizationToken` for multi-tenancy

### Step 4: Create Controller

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
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { ParseTokenPipe } from '@backend/common/generateToken';
import {
  CreateMyFeatureRequest,
  IMyFeature,
  MyFeatureToken,
  UpdateMyFeatureRequest,
} from '@shared/my-feature';
import { CUSTOMER_USER_ROLES } from '@shared/types';
import { MyFeatureService } from './my-feature.service';

@Controller('my-feature')
export class MyFeatureController {
  constructor(
    private readonly myFeatureService: MyFeatureService,
  ) {}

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

  @Get(':token')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async findOne(
    @Param('token', ParseTokenPipe) token: MyFeatureToken,
  ): Promise<{ item: IMyFeature }> {
    const item = await this.myFeatureService.findOne(token);
    return { item };
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async create(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Body() request: CreateMyFeatureRequest,
  ): Promise<IMyFeature> {
    return this.myFeatureService.create(currentUser, request);
  }

  @Put(':token')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  async update(
    @Param('token', ParseTokenPipe) token: MyFeatureToken,
    @Body() request: UpdateMyFeatureRequest,
  ): Promise<IMyFeature> {
    return this.myFeatureService.update(token, request);
  }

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

**Controller Best Practices:**
- Use `@Controller('path')` for route prefix
- Always use `@UseGuards(RolesGuard)` + `@Roles()` for auth
- Use `@CurrentUser()` to get authenticated user
- Use `ParseTokenPipe` to validate token params
- GET endpoints return objects: `{ items: T[] }` or `{ item: T }`
- POST/PUT endpoints return entity directly
- DELETE endpoints return `void`

### Step 5: Create Module

```typescript
// backend/my-feature/my-feature.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MyFeature } from './my-feature.entity';
import { MyFeatureController } from './my-feature.controller';
import { MyFeatureService } from './my-feature.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([MyFeature]),
  ],
  controllers: [MyFeatureController],
  providers: [MyFeatureService],
  exports: [MyFeatureService], // Export if used by other modules
})
export class MyFeatureModule {}
```

### Step 6: Register in App Module

```typescript
// backend/app.module.ts
import { MyFeatureModule } from './my-feature/my-feature.module';

@Module({
  imports: [
    // ... other modules
    MyFeatureModule,
    // ... other modules
  ],
})
export class AppModule {}
```

### Step 7: Generate Migration

```bash
# Generate migration from entity changes
npm run migration:generate --name=AddMyFeature

# Review generated migration in backend/migrations/
# Verify up() and down() methods

# Run migration
npm run migration:run
```

**Migration will look like:**
```typescript
// backend/migrations/1234567890-AddMyFeature.ts
export class AddMyFeature1234567890 implements MigrationInterface {
  name = 'AddMyFeature1234567890';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "my_feature" (
        "token" character varying NOT NULL,
        "title" character varying NOT NULL,
        "description" character varying,
        "userToken" character varying NOT NULL,
        "organizationToken" character varying NOT NULL,
        "createdDate" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedDate" TIMESTAMP NOT NULL DEFAULT now(),
        "deletedDate" TIMESTAMP,
        CONSTRAINT "PK_my_feature" PRIMARY KEY ("token")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "my_feature"`);
  }
}
```

### Step 8: Generate TypeScript Client

```bash
npm run client-gen
```

This generates `client/MyFeatureClient.ts`:
```typescript
// Auto-generated client functions
export function useList() {
  return useApi<{ items: IMyFeature[] }>(`/my-feature`);
}

export function list() {
  return get<{ items: IMyFeature[] }>(`/my-feature`);
}

export function findOne(token: MyFeatureToken) {
  return get<{ item: IMyFeature }>(`/my-feature/${token}`);
}

export function create(request: CreateMyFeatureRequest) {
  return post<CreateMyFeatureRequest, IMyFeature>(`/my-feature`, request);
}

export function update(token: MyFeatureToken, request: UpdateMyFeatureRequest) {
  return put<UpdateMyFeatureRequest, IMyFeature>(`/my-feature/${token}`, request);
}

export function deleteMyFeature(token: MyFeatureToken) {
  return del<void>(`/my-feature/${token}`);
}
```

### Step 9: Use in Frontend

```tsx
// web/my-feature/MyFeaturePage.tsx
import { useList, create, deleteMyFeature } from '@client/MyFeatureClient';
import { CreateMyFeatureRequest } from '@shared/my-feature';
import { Button, Input, message } from 'antd';
import React from 'react';

export const MyFeaturePage: React.FC = () => {
  const { data, isLoading, mutate } = useList();
  const [title, setTitle] = React.useState('');

  const handleCreate = async () => {
    try {
      const request: CreateMyFeatureRequest = { title };
      await create(request);
      message.success('Created!');
      setTitle('');
      mutate(); // Refresh list
    } catch (error) {
      message.error('Failed to create');
    }
  };

  const handleDelete = async (token: string) => {
    try {
      await deleteMyFeature(token);
      message.success('Deleted!');
      mutate(); // Refresh list
    } catch (error) {
      message.error('Failed to delete');
    }
  };

  if (isLoading) return <Spin />;

  return (
    <Column gap={16}>
      <Row gap={8}>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
        />
        <Button onClick={handleCreate}>Create</Button>
      </Row>

      {data.items.map(item => (
        <Row key={item.token} gap={8}>
          <span>{item.title}</span>
          <Button danger onClick={() => handleDelete(item.token)}>
            Delete
          </Button>
        </Row>
      ))}
    </Column>
  );
};
```

## Advanced Patterns

### Relations

**One-to-Many:**
```typescript
// User has many MyFeatures
@Entity()
export class User {
  @OneToMany(() => MyFeature, myFeature => myFeature.user)
  myFeatures?: MyFeature[];
}

// MyFeature belongs to User
@Entity()
export class MyFeature {
  @ManyToOne(() => User, user => user.myFeatures)
  @JoinColumn({ name: 'userToken' })
  user?: User;
}

// Load with relations
const features = await this.myFeatures.find({
  where: { organizationToken },
  relations: ['user'],
});
```

**Many-to-Many:**
```typescript
@Entity()
export class MyFeature {
  @ManyToMany(() => Tag)
  @JoinTable()
  tags?: Tag[];
}

// Load with relations
const feature = await this.myFeatures.findOne({
  where: { token },
  relations: ['tags'],
});
```

### Indexes

```typescript
@Entity()
@Index(['organizationToken', 'createdDate'])
export class MyFeature {
  // ... fields
}
```

### Unique Constraints

```typescript
@Entity()
export class MyFeature {
  @Column({ unique: true })
  slug: string;
}

// Or composite unique
@Entity()
@Index(['organizationToken', 'slug'], { unique: true })
export class MyFeature {
  // ...
}
```

### Enums

```typescript
// shared/my-feature.ts
export enum MyFeatureStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

// Entity
@Entity()
export class MyFeature {
  @Column({
    type: 'enum',
    enum: MyFeatureStatus,
    default: MyFeatureStatus.DRAFT,
  })
  status: MyFeatureStatus;
}
```

## Testing

### Unit Test Service

```typescript
// backend/my-feature/my-feature.service.test.ts
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MyFeatureService } from './my-feature.service';
import { MyFeature } from './my-feature.entity';

describe('MyFeatureService', () => {
  let service: MyFeatureService;
  let mockRepository: any;

  beforeEach(async () => {
    mockRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      find: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        MyFeatureService,
        {
          provide: getRepositoryToken(MyFeature),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<MyFeatureService>(MyFeatureService);
  });

  it('should create a feature', async () => {
    const mockFeature = { token: 'mf_test123', title: 'Test' };
    mockRepository.create.mockReturnValue(mockFeature);
    mockRepository.save.mockResolvedValue(mockFeature);

    const result = await service.create(
      { token: 'u_test', organizationToken: 'o_test' } as any,
      { title: 'Test' },
    );

    expect(result).toEqual(mockFeature);
    expect(mockRepository.save).toHaveBeenCalled();
  });
});
```

### Test Endpoint

```bash
# Start test backend
npm run backend:testing

# In another terminal
npm run backend:test
```

## Common Pitfalls

1. **Forgetting to add module to app.module.ts**
2. **Not running migration after entity changes**
3. **Missing token generation**: `static generateToken = generateToken<T>('prefix_')`
4. **Missing organizationToken** for multi-tenancy
5. **Not using soft delete** (`@DeleteDateColumn()` and `softRemove()`)
6. **Forgetting client generation** after adding controller
7. **Not exporting service** from module if used elsewhere
8. **Missing type guards** in shared types
9. **Incorrect relation decorators** (forgetting `@JoinColumn`)
10. **Not filtering by organizationToken** in queries

## Checklist

- [ ] Define types in `shared/`
- [ ] Create entity in `backend/module/`
- [ ] Create service in `backend/module/`
- [ ] Create controller in `backend/module/`
- [ ] Create module in `backend/module/`
- [ ] Register module in `app.module.ts`
- [ ] Generate and run migration
- [ ] Run client generation
- [ ] Test endpoints
- [ ] Use in frontend

## Related Guides

- [Exposing APIs](./exposing-apis.md) - Controller and client generation details
- [Database Migrations](./database-migrations.md) - Migration best practices
- [Authentication & Authorization](./authentication-authorization.md) - Securing endpoints

## Real Examples in Codebase

- Simple entity: `backend/goals/goal.entity.ts`
- With relations: `backend/feedback/feedback.entity.ts`
- Complex entity: `backend/review-cycles/review-cycle.entity.ts`
