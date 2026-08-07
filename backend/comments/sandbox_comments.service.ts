import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Comment } from './comment.entity';

@Injectable()
export class SandboxCommentsService {
  constructor(
    @InjectRepository(Comment) private readonly comments: Repository<Comment>,
  ) {}

  async adjustCreationDate(token: string, date: Date) {
    const comment = await this.comments.findOneOrFail({
      where: { token },
    });
    comment.createdDate = date;
    comment.updatedDate = date;
    await this.comments.save(comment);
  }
}
