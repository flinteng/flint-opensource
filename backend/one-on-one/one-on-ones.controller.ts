import { OneOnOneActivityEventType } from '@backend/activity/activity_event.entity';
import {
  CurrentUser,
  CustomerUser,
} from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ICustomerUserSnapshot } from '@backend/auth/session_user';
import { ParseTokenPipe } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseBoolPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { IComment } from '@shared/comments';
import {
  ActionItemToken,
  AgendaItemToken,
  IActionItem,
  IAgendaItem,
  IOneOnOne,
  IOneOnOneDetails,
  IOneOnOneRelationship,
  OneOnOneRelationshipToken,
  OneOnOneToken,
  isActionItemToken,
  isAgendaItemToken,
} from '@shared/one-on-one';
import {
  CUSTOMER_USER_ROLES,
  FLINT_INTERNAL_USER_ROLES,
  IUser,
  OrganizationToken,
  UserToken,
} from '@shared/types';
import { addHours } from 'date-fns';
import { IsNull, MoreThan } from 'typeorm';

import { sortedActionItems, sortedAgendaItems } from './common';
import { OneOnOnesService } from './one-on-ones.service';

@Controller('one-on-ones')
@UseGuards(RolesGuard)
export class OneOnOnesController {
  constructor(private readonly oneOnOneService: OneOnOnesService) {}

  @Get('/manager')
  @Roles(...CUSTOMER_USER_ROLES)
  async managerOneOnOne(
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ): Promise<IOneOnOneDetails> {
    return await this.oneOnOneService.managerOneOnOne(currentUser);
  }

  @Post('/welcome')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async sendWelcome(
    @Body('organizationToken', ParseTokenPipe(Organization))
    organizationToken: OrganizationToken,
  ): Promise<void> {
    await this.oneOnOneService.sendWelcome(organizationToken);
  }

  @Get('relationships')
  @Roles(...CUSTOMER_USER_ROLES)
  oneOnOneRelationships(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Query('archived', new DefaultValuePipe(false), ParseBoolPipe)
    archived?: boolean,
  ): Promise<IOneOnOneRelationship[]> {
    return this.oneOnOneService.findRelationships(currentUser.token, archived);
  }

  @Get('relationships/:relationshipToken')
  @Roles(...CUSTOMER_USER_ROLES)
  relationship(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('relationshipToken') relationshipToken: OneOnOneRelationshipToken,
  ): Promise<IOneOnOneRelationship> {
    return this.assertRelationshipAccess(relationshipToken, currentUser.token);
  }

  @Patch('relationships/:relationshipToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async updateRelationship(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('relationshipToken') relationshipToken: OneOnOneRelationshipToken,
    @Body()
    updates: Pick<
      IOneOnOneRelationship,
      'startDate' | 'schedule' | 'scheduleUpdatedDate' | 'daysOfWeek'
    >,
  ): Promise<IOneOnOneRelationship> {
    await this.assertRelationshipAccess(relationshipToken, currentUser.token);
    return await this.oneOnOneService.updateRelationship(
      currentUser,
      relationshipToken,
      updates,
    );
  }

  @Get(':oneOnOneToken/notes')
  @Roles(...CUSTOMER_USER_ROLES)
  async oneOnOneNotes(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
  ): Promise<{
    otherSharedNotes?: string;
    sharedNotes?: string;
    privateNote?: string;
    otherUser: IUser;
    oneOnOneToken: OneOnOneToken;
  }> {
    await this.assertOneOnOneAccess(oneOnOneToken, currentUser.token);
    return await this.oneOnOneService.getNotes(currentUser, oneOnOneToken);
  }

  @Get(':oneOnOneToken/entity-notes')
  @Roles(...CUSTOMER_USER_ROLES)
  async entityNotes(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
  ): Promise<Record<AgendaItemToken | ActionItemToken, IComment[]>> {
    await this.assertOneOnOneAccess(oneOnOneToken, currentUser.token);
    return await this.oneOnOneService.getEntityNotes(oneOnOneToken);
  }

  @Get(':userToken/details')
  @Roles(...CUSTOMER_USER_ROLES)
  oneOnOneDetails(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('userToken') userToken: UserToken,
  ): Promise<IOneOnOneDetails> {
    return this.oneOnOneService.getLatestOrCreate(currentUser, userToken);
  }

  @Get(':userToken/:oneOnOneToken/details')
  @Roles(...CUSTOMER_USER_ROLES)
  async pastOneOnOne(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('userToken') otherUserToken: UserToken,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
  ): Promise<IOneOnOneDetails> {
    await this.assertOneOnOneAccess(oneOnOneToken, currentUser.token);
    // eslint-disable-next-line @typescript-eslint/return-await
    return await this.oneOnOneService.pastOneOnOne(
      currentUser,
      otherUserToken,
      oneOnOneToken,
    );
  }

  @Get(':userToken/list')
  @Roles(...CUSTOMER_USER_ROLES)
  listOneOnOnes(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('userToken') userToken: UserToken,
  ): Promise<Array<Pick<IOneOnOne, 'token' | 'endedDate'>>> {
    return this.oneOnOneService.listOneOnOnes(currentUser, userToken);
  }

  @Put(':relationshipToken/archive')
  @Roles(...CUSTOMER_USER_ROLES)
  async archiveRelationship(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('relationshipToken') relationshipToken: OneOnOneRelationshipToken,
  ) {
    await this.assertRelationshipAccess(relationshipToken, currentUser.token);
    await this.oneOnOneService.archiveRelationship(
      relationshipToken,
      currentUser.organizationToken,
      true,
    );
  }

  @Delete(':relationshipToken/archive')
  @Roles(...CUSTOMER_USER_ROLES)
  async unarchiveRelationship(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('relationshipToken') relationshipToken: OneOnOneRelationshipToken,
  ) {
    await this.assertRelationshipAccess(relationshipToken, currentUser.token);
    await this.oneOnOneService.archiveRelationship(
      relationshipToken,
      currentUser.organizationToken,
      false,
    );
  }

  @Put(':oneOnOneToken/shared-notes')
  @Roles(...CUSTOMER_USER_ROLES)
  async updateSharedNote(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Body('note') note: string | null,
  ) {
    await this.assertOneOnOneAccess(oneOnOneToken, currentUser.token);
    await this.oneOnOneService.updateSharedNote(
      currentUser,
      oneOnOneToken,
      note,
    );
  }

  @Post(':oneOnOneToken/agenda_items')
  @Roles(...CUSTOMER_USER_ROLES)
  async createAgendaItem(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Body('text') text: string | null,
  ): Promise<IAgendaItem> {
    const oneOnOne = await this.assertOneOnOneAccess(
      oneOnOneToken,
      currentUser.token,
    );
    const agendaItem = await this.oneOnOneService.createAgendaItem(
      oneOnOneToken,
      text,
      currentUser.token,
    );
    await this.oneOnOneService.recordActivity({
      type: OneOnOneActivityEventType.ADD_AGENDA_ITEM,
      userToken: currentUser.token,
      organizationToken: currentUser.organizationToken,
      relationshipToken: oneOnOne.relationshipToken,
      agendaItemToken: agendaItem.token,
    });
    return agendaItem;
  }

  @Get(':oneOnOneToken/agenda_items')
  @Roles(...CUSTOMER_USER_ROLES)
  async agendaItems(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
  ): Promise<IAgendaItem[]> {
    const oneOnOne = await this.assertOneOnOneAccess(
      oneOnOneToken,
      currentUser.token,
    );
    return sortedAgendaItems(oneOnOne);
  }

  @Get(':oneOnOneToken/action_items')
  @Roles(...CUSTOMER_USER_ROLES)
  async actionItems(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
  ): Promise<IActionItem[]> {
    const oneOnOne = await this.assertOneOnOneAccess(
      oneOnOneToken,
      currentUser.token,
    );
    return sortedActionItems(oneOnOne);
  }

  @Get('assigned_action_items')
  @Roles(...CUSTOMER_USER_ROLES)
  assignedActionItems(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<IActionItem[]> {
    return this.oneOnOneService.findActionItems({
      where: [
        {
          assignedToToken: currentUser.token,
          completedDate: MoreThan(addHours(new Date(), -24)),
        },
        {
          assignedToToken: currentUser.token,
          completedDate: IsNull(),
        },
      ],
      order: {
        createdDate: 'DESC',
      },
      relations: {
        oneOnOnes: {
          ownerUser: true,
          counterpartUser: true,
        },
        completedBy: true,
      },
    });
  }

  @Post(':oneOnOneToken/action_items')
  @Roles(...CUSTOMER_USER_ROLES)
  async createActionItem(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Body('text') text: string | null,
  ): Promise<IActionItem> {
    const oneOnOne = await this.assertOneOnOneAccess(
      oneOnOneToken,
      currentUser.token,
    );
    const actionItem = await this.oneOnOneService.createActionItem(
      oneOnOneToken,
      text,
      currentUser.token,
    );
    await this.oneOnOneService.recordActivity({
      type: OneOnOneActivityEventType.ADD_ACTION_ITEM,
      userToken: currentUser.token,
      organizationToken: currentUser.organizationToken,
      relationshipToken: oneOnOne.relationshipToken,
      actionItemToken: actionItem.token,
    });
    return actionItem;
  }

  @Put(':oneOnOneToken/endDate')
  @Roles(...CUSTOMER_USER_ROLES)
  async endOneOnOne(
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<void> {
    await this.assertOneOnOneAccess(oneOnOneToken, currentUser.token);
    await this.oneOnOneService.end(
      oneOnOneToken,
      currentUser.organizationToken,
    );
  }

  @Put(':oneOnOneToken/agenda_items/sorted')
  @Roles(...CUSTOMER_USER_ROLES)
  async sortAgendaItems(
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Body() sortedAgenda: AgendaItemToken[],
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<void> {
    await this.assertOneOnOneAccess(oneOnOneToken, currentUser.token);
    await this.oneOnOneService.sortAgendaItems(oneOnOneToken, sortedAgenda);
  }

  @Put(':oneOnOneToken/action_items/sorted')
  @Roles(...CUSTOMER_USER_ROLES)
  async sortActionItems(
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Body() sortedActionItems: ActionItemToken[],
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ): Promise<void> {
    await this.assertOneOnOneAccess(oneOnOneToken, currentUser.token);
    await this.oneOnOneService.sortActionItems(
      oneOnOneToken,
      sortedActionItems,
    );
  }

  @Put(':oneOnOneToken/private-note')
  @Roles(...CUSTOMER_USER_ROLES)
  async updatePrivateNote(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Body('note') note: string,
  ): Promise<void> {
    await this.assertOneOnOneAccess(oneOnOneToken, currentUser.token);
    await this.oneOnOneService.updatePrivateNote(
      currentUser,
      oneOnOneToken,
      note,
    );
  }

  @Post(':oneOnOneToken/entities/:entityToken/notes')
  @Roles(...CUSTOMER_USER_ROLES)
  async addEntityNote(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Param('entityToken') entityToken: AgendaItemToken | ActionItemToken,
    @Body('text') text: string,
  ): Promise<IComment> {
    const oneOnOne = await this.assertOneOnOneAccess(
      oneOnOneToken,
      currentUser.token,
    );
    const note = await this.oneOnOneService.addEntityNote(
      currentUser,
      oneOnOneToken,
      entityToken,
      text,
    );
    if (isAgendaItemToken(entityToken)) {
      await this.oneOnOneService.recordActivity({
        type: OneOnOneActivityEventType.ADD_AGENDA_ITEM_NOTE,
        userToken: currentUser.token,
        organizationToken: currentUser.organizationToken,
        relationshipToken: oneOnOne.relationshipToken,
        agendaItemToken: entityToken,
      });
    } else if (isActionItemToken(entityToken)) {
      await this.oneOnOneService.recordActivity({
        type: OneOnOneActivityEventType.ADD_ACTION_ITEM_NOTE,
        userToken: currentUser.token,
        organizationToken: currentUser.organizationToken,
        relationshipToken: oneOnOne.relationshipToken,
        actionItemToken: entityToken,
      });
    }

    return note;
  }

  @Patch(':oneOnOneToken/entities/:entityToken/notes/:commentToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async updateEntityNote(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Param('entityToken') entityToken: AgendaItemToken | ActionItemToken,
    @Param('commentToken') commentToken: string,
    @Body('text') text: string,
  ): Promise<IComment> {
    await this.assertOneOnOneAccess(oneOnOneToken, currentUser.token);
    const note = await this.oneOnOneService.updateEntityNote(
      oneOnOneToken,
      entityToken,
      commentToken,
      text,
    );
    return note;
  }

  @Delete(':oneOnOneToken/entities/:entityToken/notes/:commentToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async deleteEntityNote(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Param('entityToken') entityToken: AgendaItemToken | ActionItemToken,
    @Param('commentToken') commentToken: string,
  ): Promise<void> {
    await this.assertOneOnOneAccess(oneOnOneToken, currentUser.token);
    await this.oneOnOneService.deleteEntityNote(
      oneOnOneToken,
      entityToken,
      commentToken,
    );
  }

  private async assertOneOnOneAccess(
    oneOnOneToken: OneOnOneToken,
    userToken: UserToken,
  ) {
    const oneOnOne = await this.oneOnOneService.canAccess(
      oneOnOneToken,
      userToken,
    );
    if (!oneOnOne) {
      throw new NotFoundException();
    }

    return oneOnOne;
  }

  private async assertRelationshipAccess(
    relationshipToken: OneOnOneRelationshipToken,
    userToken: UserToken,
  ) {
    const relationship = await this.oneOnOneService.canAccessRelationship(
      relationshipToken,
      userToken,
    );
    if (!relationship) {
      throw new NotFoundException();
    }

    return relationship;
  }

  @Put(':oneOnOneToken/agenda_items/:agendaItemToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async updateAgendaItem(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Param('agendaItemToken') agendaItemToken: AgendaItemToken,
    @Body('text') text: string,
  ): Promise<void> {
    await this.assertCanUpdateAgendaItem(agendaItemToken, currentUser.token);
    await this.oneOnOneService.updateAgendaItem(
      agendaItemToken,
      { text },
      oneOnOneToken,
    );
  }

  @Put(':oneOnOneToken/action_items/:actionItemToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async updateActionItem(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Param('actionItemToken') actionItemToken: ActionItemToken,
    @Body('text') text: string,
  ): Promise<void> {
    await this.assertCanUpdateActionItem(actionItemToken, currentUser.token);
    await this.oneOnOneService.updateActionItem(
      actionItemToken,
      { text },
      oneOnOneToken,
    );
  }

  @Put(':oneOnOneToken/action_items/:actionItemToken/assigned')
  @Roles(...CUSTOMER_USER_ROLES)
  async assignActionItem(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Param('actionItemToken') actionItemToken: ActionItemToken,
    @Body('assignedTo') assignedToToken: UserToken | null,
  ): Promise<void> {
    await this.assertCanUpdateActionItem(actionItemToken, currentUser.token);
    await this.oneOnOneService.updateActionItem(
      actionItemToken,
      { assignedToToken },
      oneOnOneToken,
    );
  }

  @Delete(':oneOnOneToken/agenda_items/:agendaItemToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async removeAgendaItem(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Param('agendaItemToken') agendaItemToken: AgendaItemToken,
  ): Promise<void> {
    await this.assertCanUpdateAgendaItem(agendaItemToken, currentUser.token);
    await this.oneOnOneService.removeAgendaItem(oneOnOneToken, agendaItemToken);
  }

  @Delete(':oneOnOneToken/action_items/:actionItemToken')
  @Roles(...CUSTOMER_USER_ROLES)
  async removeActionItem(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Param('actionItemToken') actionItemToken: ActionItemToken,
  ): Promise<void> {
    await this.assertCanUpdateActionItem(actionItemToken, currentUser.token);
    await this.oneOnOneService.removeActionItem(oneOnOneToken, actionItemToken);
  }

  @Put(':oneOnOneToken/agenda_items/:agendaItemToken/completed')
  @Roles(...CUSTOMER_USER_ROLES)
  async completeAgendaItem(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Param('agendaItemToken') agendaItemToken: AgendaItemToken,
  ): Promise<void> {
    const oneOnOne = await this.assertOneOnOneAccess(
      oneOnOneToken,
      currentUser.token,
    );
    await this.assertCanUpdateAgendaItem(agendaItemToken, currentUser.token);
    const agendaItem = await this.oneOnOneService.updateAgendaItem(
      agendaItemToken,
      {
        completedDate: new Date(),
        completedByToken: currentUser.token,
      },
      oneOnOneToken,
    );
    await this.oneOnOneService.recordActivity({
      type: OneOnOneActivityEventType.COMPLETE_AGENDA_ITEM,
      userToken: currentUser.token,
      organizationToken: currentUser.organizationToken,
      relationshipToken: oneOnOne.relationshipToken,
      agendaItemToken: agendaItem.token,
    });
  }

  @Delete(':oneOnOneToken/agenda_items/:agendaItemToken/completed')
  @Roles(...CUSTOMER_USER_ROLES)
  async uncompleteAgendaItem(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Param('agendaItemToken') agendaItemToken: AgendaItemToken,
  ): Promise<void> {
    await this.assertCanUpdateAgendaItem(agendaItemToken, currentUser.token);
    await this.oneOnOneService.updateAgendaItem(
      agendaItemToken,
      {
        completedDate: null,
        completedByToken: null,
      },
      oneOnOneToken,
    );
  }

  @Put(':oneOnOneToken/action_items/:actionItemToken/completed')
  @Roles(...CUSTOMER_USER_ROLES)
  async completeActionItem(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Param('actionItemToken') actionItemToken: ActionItemToken,
  ): Promise<void> {
    const oneOnOne = await this.assertOneOnOneAccess(
      oneOnOneToken,
      currentUser.token,
    );
    await this.assertCanUpdateActionItem(actionItemToken, currentUser.token);
    const actionItem = await this.oneOnOneService.updateActionItem(
      actionItemToken,
      {
        completedDate: new Date(),
        completedByToken: currentUser.token,
      },
      oneOnOneToken,
    );
    await this.oneOnOneService.recordActivity({
      type: OneOnOneActivityEventType.COMPLETE_ACTION_ITEM,
      userToken: currentUser.token,
      organizationToken: currentUser.organizationToken,
      relationshipToken: oneOnOne.relationshipToken,
      actionItemToken: actionItem.token,
    });
  }

  @Delete(':oneOnOneToken/action_items/:actionItemToken/completed')
  @Roles(...CUSTOMER_USER_ROLES)
  async uncompleteActionItem(
    @CurrentUser() currentUser: ICustomerUserSnapshot,
    @Param('oneOnOneToken') oneOnOneToken: OneOnOneToken,
    @Param('actionItemToken') actionItemToken: ActionItemToken,
  ): Promise<void> {
    await this.assertCanUpdateActionItem(actionItemToken, currentUser.token);
    await this.oneOnOneService.updateActionItem(
      actionItemToken,
      {
        completedDate: null,
        completedByToken: null,
      },
      oneOnOneToken,
    );
  }

  private async assertCanUpdateAgendaItem(
    agendaItemToken: AgendaItemToken,
    userToken: UserToken,
  ) {
    const canAccess = await this.oneOnOneService.canUpdateAgendaItem(
      agendaItemToken,
      userToken,
    );
    if (!canAccess) {
      throw new NotFoundException();
    }
  }

  private async assertCanUpdateActionItem(
    actionItemToken: ActionItemToken,
    userToken: UserToken,
  ) {
    const canAccess = await this.oneOnOneService.canUpdateActionItem(
      actionItemToken,
      userToken,
    );
    if (!canAccess) {
      throw new NotFoundException();
    }
  }
}
