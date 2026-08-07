import {
  assignActionItem,
  completeActionItem,
  createActionItem,
  sortActionItems,
  uncompleteActionItem,
  useActionItems,
} from '@client/OneOnOnesClient';
import { mapByToken } from '@shared/mapByToken';
import {
  ActionItemToken,
  IActionItem,
  OneOnOneToken,
} from '@shared/one-on-one';
import { UserMapItem, UserToken } from '@shared/types';
import { WebSocketEventType } from '@shared/webSocketEvents';
import { useAuth } from '@web/auth/useAuth';
import * as React from 'react';

import { useWebSocketEvent } from '../common/useWebSocketEvent';
import { ActionItemDrawer } from './ActionItemDrawer';
import { ITaskItem, TaskList } from './items/TaskList';

export const ActionItemsList: React.FC<{
  oneOnOneToken: OneOnOneToken;
  otherUser: UserMapItem;
}> = ({ oneOnOneToken, otherUser }) => {
  const { user } = useAuth();
  const { selectedActionItem, reloadData, ...service } = useActionTaskItems(
    oneOnOneToken,
    [user, otherUser],
  );
  useWebSocketEvent(
    oneOnOneToken,
    WebSocketEventType.ACTION_ITEMS_UPDATED,
    () => {
      void reloadData();
    },
  );
  const handleClose = () => {
    service.select(null);
  };

  return (
    <>
      <TaskList title="Actions" taskService={service} otherUser={otherUser} />
      {selectedActionItem && (
        <ActionItemDrawer
          actionItem={selectedActionItem}
          onClose={handleClose}
          oneOnOneToken={oneOnOneToken}
          otherUser={otherUser}
        />
      )}
    </>
  );
};

const useActionTaskItems = (
  oneOnOneToken: OneOnOneToken,
  assignableOwners: UserMapItem[],
) => {
  const { data: sortedActionItems, mutate: reloadData } =
    useActionItems(oneOnOneToken);
  const [selectedActionItemToken, setSelectedActionItemToken] =
    React.useState<ActionItemToken>(null);

  const add = async (text: string): Promise<ITaskItem<ActionItemToken>> => {
    const actionItem = await createActionItem(oneOnOneToken, text);
    await reloadData();
    return actionToTask(actionItem, assignableOwners);
  };

  const resolve = async (
    updatedItem: ITaskItem<ActionItemToken>,
    resolved: boolean,
  ): Promise<void> => {
    if (resolved) {
      await completeActionItem(oneOnOneToken, updatedItem.id);
    } else {
      await uncompleteActionItem(oneOnOneToken, updatedItem.id);
    }
    await reloadData();
  };

  const assign = async (
    updatedItem: ITaskItem<ActionItemToken>,
    assignedToToken: UserToken | null,
  ): Promise<void> => {
    await assignActionItem(oneOnOneToken, updatedItem.id, assignedToToken);
    await reloadData();
  };

  const sort = async (
    newlySortedItems: Array<ITaskItem<ActionItemToken>>,
  ): Promise<void> => {
    await sortActionItems(
      oneOnOneToken,
      newlySortedItems.map((item) => item.id),
    );
    await reloadData();
  };

  const select = (taskItemId: ActionItemToken = null) => {
    setSelectedActionItemToken(taskItemId);
  };

  const actionItemMap = mapByToken(sortedActionItems);
  const selectedActionItem = selectedActionItemToken
    ? actionItemMap.get(selectedActionItemToken)
    : undefined;

  const taskItems: Array<ITaskItem<ActionItemToken>> = sortedActionItems
    ? sortedActionItems.map((actionItem) =>
        actionToTask(actionItem, assignableOwners),
      )
    : undefined;

  return {
    add,
    resolve,
    sort,
    taskItems,
    select,
    selectedActionItem,
    reloadData,
    assign,
  };
};

const actionToTask = (
  actionItem: IActionItem,
  assignableOwners: UserMapItem[],
): ITaskItem<ActionItemToken> => ({
  id: actionItem.token,
  resolved: !!actionItem.completedDate,
  text: actionItem.text,
  owner: actionItem.assignedTo,
  assignableOwners,
});
