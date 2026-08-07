import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QuestionToken } from '@shared/questions';
import { IDraftResponse, OrganizationToken } from '@shared/types';
import { FindManyOptions, Repository } from 'typeorm';

import { DraftResponse } from './draft_response.entity';

@Injectable()
export class DraftResponseService {
  private readonly logger = new Logger(DraftResponseService.name);

  constructor(
    @InjectRepository(DraftResponse)
    private readonly draftResponses: Repository<DraftResponse>,
  ) {}

  async saveDraftResponse(
    entityToken: string,
    questionToken: QuestionToken,
    response: Pick<IDraftResponse, 'text' | 'rating'>,
    organizationToken: OrganizationToken,
  ) {
    const text = response?.text;
    const rating = response?.rating;
    const existing = await this.draftResponses.findOne({
      where: {
        entityToken,
        questionToken,
        organizationToken,
      },
    });
    if (existing) {
      existing.text = text;
      existing.rating = rating;
      await this.draftResponses.save(existing);
    } else {
      const token = DraftResponse.generateToken();
      await this.draftResponses.insert({
        token,
        entityToken,
        questionToken,
        organizationToken,
        text,
        rating,
      });
    }
  }

  async removeDraftResponse(
    entityToken: string,
    questionToken: QuestionToken,
    organizationToken: OrganizationToken,
  ) {
    const existing = await this.draftResponses.findOne({
      where: {
        entityToken,
        questionToken,
        organizationToken,
      },
    });
    if (existing) {
      await this.draftResponses.remove(existing);
    }
  }

  findAndCount(options: FindManyOptions<DraftResponse>) {
    return this.draftResponses.findAndCount(options);
  }
}
