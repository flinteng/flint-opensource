import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  CreateTagGroupRequest,
  CreateTagGroupResponse,
  CreateTagRequest,
  CreateTagResponse,
  DeleteTagResponse,
  GetTagGroupResponse,
  ITag,
  ITagGroup,
  ListTagGroupsResponse,
  TagGroupToken,
  TagToken,
  UpdateTagGroupRequest,
  UpdateTagGroupResponse,
  UpdateTagRequest,
  UpdateTagResponse,
  isTagGroupToken,
  isTagToken,
} from '@shared/tags';
import { OrganizationToken } from '@shared/types';
import { DataSource, In, Repository } from 'typeorm';

import { Tag } from './tag.entity';
import { TagGroup } from './tag_group.entity';

@Injectable()
export class TagService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
    @InjectRepository(TagGroup)
    private readonly groupRepository: Repository<TagGroup>,
  ) {}

  async listGroups(
    currentUser: ISessionUserSnapshot,
  ): Promise<ListTagGroupsResponse> {
    const groups = await this.groupRepository.find({
      where: {
        organizationToken: currentUser.organizationToken,
      },
      relations: ['tags'],
      order: { tags: { position: 'DESC', createdDate: 'DESC' } },
    });
    return { groups };
  }

  async createGroup(
    currentUser: ISessionUserSnapshot,
    request: CreateTagGroupRequest,
  ): Promise<CreateTagGroupResponse> {
    const group = await this.groupRepository.save({
      token: TagGroup.generateToken(),
      organizationToken: currentUser.organizationToken,
      name: request.name,
    });
    return { group };
  }

  async deleteGroup(
    currentUser: ISessionUserSnapshot,
    groupToken: TagGroupToken,
  ): Promise<void> {
    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const groupRepository =
        transactionalEntityManager.getRepository(TagGroup);
      const tagRepository = transactionalEntityManager.getRepository(Tag);

      const group = await groupRepository.findOne({
        where: {
          token: groupToken,
          organizationToken: currentUser.organizationToken,
        },
        relations: ['tags'],
      });

      if (!group) {
        return;
      }
      await tagRepository.softRemove(group.tags);
      await groupRepository.softRemove(group);
    });
  }

  async updateGroup(
    currentUser: ISessionUserSnapshot,
    groupToken: TagGroupToken,
    request: UpdateTagGroupRequest,
  ): Promise<UpdateTagGroupResponse> {
    if (!isTagGroupToken(groupToken)) {
      return null;
    }
    if (!request.name) {
      return null;
    }
    const group = await this.groupRepository.findOne({
      where: {
        token: groupToken,
        organizationToken: currentUser.organizationToken,
      },
    });
    if (!group) {
      return null;
    }
    group.name = request.name;
    await this.groupRepository.save(group);
    return {
      group: await this.getGroupWithTags(
        groupToken,
        currentUser.organizationToken,
      ),
    };
  }

  async getGroup(
    currentUser: ISessionUserSnapshot,
    groupToken: TagGroupToken,
  ): Promise<GetTagGroupResponse> {
    if (!isTagGroupToken(groupToken)) {
      return null;
    }
    const group = await this.getGroupWithTags(
      groupToken,
      currentUser.organizationToken,
    );
    return { group };
  }

  async update(
    currentUser: ISessionUserSnapshot,
    request: UpdateTagRequest,
  ): Promise<UpdateTagResponse> {
    if (!isTagToken(request.token)) {
      return null;
    }
    if (!request.name) {
      return null;
    }
    const tag = await this.getTag(request.token, currentUser.organizationToken);
    if (!tag) {
      return null;
    }
    tag.label = request.name;
    tag.description = request.description;
    await this.tagRepository.save(tag);

    const updatedTag = await this.getTag(
      request.token,
      currentUser.organizationToken,
    );
    return { tag: updatedTag };
  }

  async create(
    currentUser: ISessionUserSnapshot,
    request: CreateTagRequest,
  ): Promise<CreateTagResponse> {
    if (!request.name || !isTagGroupToken(request.groupToken)) {
      return null;
    }
    const group = await this.groupRepository.findOneBy({
      token: request.groupToken,
      organizationToken: currentUser.organizationToken,
    });
    if (!group) {
      return null;
    }

    await this.tagRepository.save({
      token: Tag.generateToken(),
      organizationToken: currentUser.organizationToken,
      group,
      label: request.name,
      description: request.description,
      position: 0,
    });

    return {};
  }

  async delete(
    currentUser: ISessionUserSnapshot,
    token: TagToken,
  ): Promise<DeleteTagResponse> {
    if (!isTagToken(token)) {
      return null;
    }
    await this.tagRepository.softDelete({
      token,
      organizationToken: currentUser.organizationToken,
    });

    return {};
  }

  async findTags(tokens: TagToken[]): Promise<ITag[]> {
    return await this.tagRepository.find({
      where: {
        token: In(tokens),
      },
    });
  }

  private async getGroupWithTags(
    token: TagGroupToken,
    organizationToken: OrganizationToken,
  ): Promise<ITagGroup> {
    return await this.groupRepository.findOne({
      where: {
        organizationToken,
        token,
      },
      relations: ['tags'],
      order: { tags: { position: 'DESC', createdDate: 'DESC' } },
    });
  }

  private async getTag(
    token: TagToken,
    organizationToken: OrganizationToken,
  ): Promise<ITag> {
    return await this.tagRepository.findOne({
      where: {
        token,
        organizationToken,
      },
    });
  }
}
