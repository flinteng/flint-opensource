# Adding Components

This guide covers how to create reusable React components in the Flint web application.

## Overview

Flint uses:
- **React** with TypeScript and functional components
- **Styled Components** for custom styling
- **Ant Design** for UI primitives (buttons, inputs, modals, etc.)
- **Custom layout components** (`Column`, `Row`, `Pane`)

## Prerequisites

- React and TypeScript basics
- Understanding of styled-components
- Familiarity with Ant Design (optional but helpful)

## Component Organization

```
web/
├── components/          # Shared/common components
│   ├── layout/         # Layout primitives (Column, Row, Spacer)
│   ├── typography/     # Text components (Header1, Text, etc.)
│   ├── Pane.tsx        # Card/container component
│   ├── PageHeader.tsx  # Standard page header
│   └── ...
└── my-feature/          # Feature-specific components
    ├── MyFeaturePage.tsx
    ├── MyFeatureList.tsx
    └── MyFeatureCard.tsx
```

**Guidelines:**
- Put **shared/reusable** components in `web/components/`
- Put **feature-specific** components in the feature directory (e.g., `web/goals/`)
- Keep components focused and composable

## Step-by-Step Guide

### 1. Create a Basic Component

```tsx
// web/my-feature/MyComponent.tsx
import React from 'react';

interface MyComponentProps {
  title: string;
  onClick?: () => void;
  children?: React.ReactNode;
}

export const MyComponent: React.FC<MyComponentProps> = ({
  title,
  onClick,
  children,
}) => {
  return (
    <div>
      <h2>{title}</h2>
      {children}
      {onClick && <button onClick={onClick}>Click me</button>}
    </div>
  );
};
```

**Best Practices:**
- Use `interface` for props (not `type`)
- Destructure props in function signature
- Optional props use `?`
- Export as named export (`export const`, not `export default`)

### 2. Add Styling with Styled Components

```tsx
import styled from 'styled-components';
import { Column } from '@web/components/layout';

interface MyComponentProps {
  title: string;
  variant?: 'primary' | 'secondary';
}

export const MyComponent: React.FC<MyComponentProps> = ({
  title,
  variant = 'primary',
}) => {
  return (
    <Container variant={variant}>
      <Title>{title}</Title>
      <Content>
        {/* Content */}
      </Content>
    </Container>
  );
};

const Container = styled.div<{ variant: 'primary' | 'secondary' }>`
  padding: 16px;
  border-radius: 8px;
  background-color: ${props =>
    props.variant === 'primary' ? '#ffffff' : '#f5f5f5'};
  border: 1px solid #d9d9d9;
`;

const Title = styled.h3`
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 600;
  color: #262626;
`;

const Content = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;
```

**Styling Tips:**
- Define styled components at bottom of file
- Use TypeScript for styled component props: `styled.div<{ active: boolean }>`
- Use theme colors when available
- Keep styles close to component (don't create separate `.styles.ts` files)

### 3. Use Layout Components

Flint provides layout primitives for consistent spacing:

```tsx
import { Column, Row, Spacer, GrowingSpacer } from '@web/components/layout';

export const MyComponent: React.FC = () => {
  return (
    <Column gap={16}>
      {/* Vertical stack with 16px gaps */}
      <div>Item 1</div>
      <div>Item 2</div>

      <Row gap={8} alignItems="center">
        {/* Horizontal row with 8px gaps */}
        <span>Label:</span>
        <strong>Value</strong>
        <GrowingSpacer />  {/* Pushes following items to the right */}
        <button>Action</button>
      </Row>

      <Spacer height={24} />  {/* Fixed 24px vertical space */}

      <div>More content</div>
    </Column>
  );
};
```

**Layout Components:**
- `Column` - Vertical flex container with configurable gap
- `Row` - Horizontal flex container with configurable gap
- `Spacer` - Fixed spacing (`height` or `width`)
- `GrowingSpacer` - Flexible spacing (pushes content apart)

**Props:**
- `gap` - Spacing between children (number in pixels)
- `alignItems` - CSS align-items value
- `justifyContent` - CSS justify-content value
- `wrap` - Enable flex-wrap

### 4. Use Ant Design Components

```tsx
import { Button, Input, message, Typography, Modal, Select } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';

export const MyForm: React.FC = () => {
  const [value, setValue] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await saveData(value);
      message.success('Saved successfully!');
    } catch (error) {
      message.error('Failed to save');
    } finally {
      setLoading(false);
    }
  };

  const showConfirmation = () => {
    Modal.confirm({
      title: 'Are you sure?',
      content: 'This action cannot be undone.',
      onOk: handleDelete,
    });
  };

  return (
    <Column gap={16}>
      <Typography.Title level={3}>My Form</Typography.Title>

      <Input
        placeholder="Enter value"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />

      <Select
        placeholder="Select option"
        options={[
          { value: 'option1', label: 'Option 1' },
          { value: 'option2', label: 'Option 2' },
        ]}
      />

      <Row gap={8}>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          loading={loading}
          onClick={handleSubmit}
        >
          Submit
        </Button>

        <Button
          danger
          icon={<DeleteOutlined />}
          onClick={showConfirmation}
        >
          Delete
        </Button>
      </Row>
    </Column>
  );
};
```

**Common Ant Design Components:**
- `Button` - Actions (`type="primary"`, `danger`, `loading`)
- `Input`, `Input.TextArea` - Text inputs
- `Select` - Dropdowns
- `Modal` - Dialogs (`Modal.confirm()`, `Modal.info()`)
- `message` - Toast notifications (`message.success()`, `message.error()`)
- `Typography` - Text styles (`Typography.Title`, `Typography.Text`)
- `Tabs` - Tab navigation
- `Table` - Data tables

### 5. Use Pane Component (Desktop Only)

`Pane` creates a white card with border/shadow on desktop:

```tsx
import { Pane, PaneHeader } from '@web/components/Pane';
import { Button } from 'antd';

export const MyFeature: React.FC = () => {
  return (
    <Pane>
      <PaneHeader
        title="My Feature"
        extras={<Button type="primary">Action</Button>}
      />
      <Column gap={16}>
        {/* Pane content */}
      </Column>
    </Pane>
  );
};
```

**Note:** Pane only renders on desktop (automatically removed on mobile)

### 6. Make Component Responsive

```tsx
import { useResponsive } from 'react-responsive';
import styled from 'styled-components';

export const MyComponent: React.FC = () => {
  const { isMobile } = useResponsive();

  return (
    <Container isMobile={isMobile}>
      <Title size={isMobile ? 'small' : 'large'}>
        My Title
      </Title>

      {isMobile ? (
        <MobileView />
      ) : (
        <DesktopView />
      )}
    </Container>
  );
};

const Container = styled.div<{ isMobile: boolean }>`
  padding: ${props => props.isMobile ? '8px' : '16px'};
  display: ${props => props.isMobile ? 'block' : 'flex'};
`;

const Title = styled.h2<{ size: 'small' | 'large' }>`
  font-size: ${props => props.size === 'small' ? '18px' : '24px'};
`;
```

### 7. Add Data Fetching

```tsx
import { useListGoals } from '@client/GoalsClient';
import { Spin } from 'antd';

export const GoalsList: React.FC = () => {
  const { data, isLoading, error } = useListGoals();

  if (isLoading) {
    return <Spin size="large" />;
  }

  if (error) {
    return <div>Error loading goals: {error.message}</div>;
  }

  return (
    <Column gap={16}>
      {data.goals.map(goal => (
        <GoalCard key={goal.token} goal={goal} />
      ))}
    </Column>
  );
};
```

**Data Fetching:**
- Use generated client hooks (see [Exposing APIs](./exposing-apis.md))
- Client hooks return `{ data, isLoading, error, mutate }`
- Handle loading and error states
- Use `mutate()` to revalidate data

## Common Patterns

### Conditional Rendering

```tsx
export const MyComponent: React.FC<{ user: IUser }> = ({ user }) => {
  const { isAdmin } = useAuth();

  return (
    <Column gap={16}>
      {/* Simple conditional */}
      {isAdmin && <AdminPanel />}

      {/* With else */}
      {user.hasAccess ? (
        <FullContent />
      ) : (
        <RestrictedMessage />
      )}

      {/* Multiple conditions */}
      {isAdmin ? (
        <AdminView />
      ) : user.isEnrolled ? (
        <EnrolledView />
      ) : (
        <GuestView />
      )}
    </Column>
  );
};
```

### Lists with Keys

```tsx
export const ItemList: React.FC<{ items: IItem[] }> = ({ items }) => {
  return (
    <Column gap={8}>
      {items.map(item => (
        <ItemCard key={item.token} item={item} />
      ))}
    </Column>
  );
};
```

**Always use unique `key` prop** - preferably entity tokens, never array indices.

### Event Handlers

```tsx
export const MyComponent: React.FC = () => {
  const handleClick = () => {
    console.log('Clicked!');
  };

  const handleSubmit = async () => {
    try {
      await saveData();
      message.success('Saved!');
    } catch (error) {
      message.error('Failed to save');
    }
  };

  return (
    <Column gap={8}>
      <Button onClick={handleClick}>Click me</Button>
      <Button onClick={handleSubmit}>Submit</Button>
    </Column>
  );
};
```

### Form State

```tsx
export const MyForm: React.FC = () => {
  const [formData, setFormData] = React.useState({
    title: '',
    description: '',
    priority: 'medium' as 'low' | 'medium' | 'high',
  });

  const updateField = (field: keyof typeof formData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Column gap={16}>
      <Input
        placeholder="Title"
        value={formData.title}
        onChange={(e) => updateField('title', e.target.value)}
      />

      <Input.TextArea
        placeholder="Description"
        value={formData.description}
        onChange={(e) => updateField('description', e.target.value)}
      />

      <Select
        value={formData.priority}
        onChange={(value) => updateField('priority', value)}
        options={[
          { value: 'low', label: 'Low' },
          { value: 'medium', label: 'Medium' },
          { value: 'high', label: 'High' },
        ]}
      />
    </Column>
  );
};
```

### Custom Hooks

```tsx
// web/my-feature/useMyFeature.ts
import { useState, useEffect } from 'react';

export const useMyFeature = (featureToken: FeatureToken) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [featureToken]);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await fetchData(featureToken);
      setData(result);
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, refresh: loadData };
};

// Usage:
export const MyComponent: React.FC = () => {
  const { data, loading, refresh } = useMyFeature('ft_12345');

  if (loading) return <Spin />;

  return <div>{data.name}</div>;
};
```

## Testing Components

### Manual Testing

1. **Start dev server:**
   ```bash
   npm run web
   npm run backend
   ```

2. **Navigate to page using your component**

3. **Test different states:**
   - With/without data
   - Loading states
   - Error states
   - Different user roles
   - Mobile vs desktop

### Visual Checks

- Responsive layout (resize browser)
- Spacing and alignment
- Typography (font sizes, weights)
- Colors match design
- Hover/focus states on interactive elements

## Common Pitfalls

1. **Missing keys in lists**
   ```tsx
   {/* ❌ BAD - no key */}
   {items.map(item => <div>{item.name}</div>)}

   {/* ✅ GOOD */}
   {items.map(item => <div key={item.token}>{item.name}</div>)}
   ```

2. **Inline arrow functions causing re-renders**
   ```tsx
   {/* ❌ BAD - creates new function on each render */}
   <Button onClick={() => handleClick(item.token)}>Click</Button>

   {/* ✅ GOOD - use useCallback or lift function up */}
   <Button onClick={handleClick}>Click</Button>
   ```

3. **Not handling loading/error states**
   ```tsx
   const { data, isLoading, error } = useMyData();

   // ❌ BAD - crashes if data is undefined
   return <div>{data.name}</div>;

   // ✅ GOOD
   if (isLoading) return <Spin />;
   if (error) return <div>Error: {error.message}</div>;
   return <div>{data.name}</div>;
   ```

4. **Forgetting to check isMobile**
   - Always test on mobile viewport
   - Use `isMobile` for responsive layouts

5. **Using default exports**
   ```tsx
   // ❌ BAD
   export default MyComponent;

   // ✅ GOOD
   export const MyComponent: React.FC = () => { ... };
   ```

## Complete Example

```tsx
// web/goals/GoalCard.tsx
import React from 'react';
import styled from 'styled-components';
import { Column, Row, GrowingSpacer } from '@web/components/layout';
import { Button, Tag, Typography } from 'antd';
import { EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { IGoal } from '@shared/goals';
import { useNavigate } from 'react-router-dom';
import { useResponsive } from 'react-responsive';

interface GoalCardProps {
  goal: IGoal;
  onDelete?: (token: string) => void;
}

export const GoalCard: React.FC<GoalCardProps> = ({ goal, onDelete }) => {
  const navigate = useNavigate();
  const { isMobile } = useResponsive();

  const handleEdit = () => {
    navigate(`/goals/${goal.token}`);
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(goal.token);
    }
  };

  return (
    <Container isMobile={isMobile}>
      <Column gap={8}>
        <Row gap={8} alignItems="center">
          <Typography.Text strong>{goal.title}</Typography.Text>
          <GrowingSpacer />
          {goal.status === 'completed' && (
            <Tag color="success">Completed</Tag>
          )}
        </Row>

        {goal.description && (
          <Description>{goal.description}</Description>
        )}

        <Row gap={8}>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={handleEdit}
          >
            {!isMobile && 'Edit'}
          </Button>

          {onDelete && (
            <Button
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={handleDelete}
            >
              {!isMobile && 'Delete'}
            </Button>
          )}
        </Row>
      </Column>
    </Container>
  );
};

const Container = styled.div<{ isMobile: boolean }>`
  padding: ${props => props.isMobile ? '12px' : '16px'};
  border: 1px solid #d9d9d9;
  border-radius: 8px;
  background-color: #ffffff;

  &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
`;

const Description = styled(Typography.Text)`
  color: #8c8c8c;
  font-size: 14px;
`;
```

## Related Guides

- [Adding Pages](./adding-pages.md) - Creating pages that use your components
- [Exposing APIs](./exposing-apis.md) - Fetching data for components
- [Adding Feature Flags](./adding-feature-flags.md) - Conditionally rendering components

## Real Examples in Codebase

- **Simple component:** `web/components/PageHeader.tsx`
- **Layout component:** `web/components/layout/Column.tsx`
- **Complex component:** `web/goals/GoalCard.tsx`
- **Form component:** `web/feedback/FeedbackRequestForm.tsx`
- **List component:** `web/goals/GoalsList.tsx`
