import { Impact } from '@backend/impacts/impact.entity';
import { SuggestedEntry } from '@backend/impacts/suggested_entry.entity';
import { Task } from '@backend/tasks/task.entity';
import { ITask, TaskType } from '@shared/types';
import { IsNull, MigrationInterface, QueryRunner } from 'typeorm';

export class SuggestedEntryTasksBackfill1696879008765
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const impactRepository = queryRunner.manager.getRepository(Impact);
    const taskRepository = queryRunner.manager.getRepository(Task);
    const suggestedEntryRepository =
      queryRunner.manager.getRepository(SuggestedEntry);
    const suggestions = await suggestedEntryRepository.find({
      where: {
        user: {
          deletedDate: IsNull(),
        },
      },
      relations: { user: true },
      withDeleted: true,
    });
    const tasks: ITask[] = [];
    for (const suggestion of suggestions) {
      const impact = await impactRepository.findOneBy({
        suggestedEntryToken: suggestion.token,
      });
      const task = taskRepository.create({
        token: Task.generateToken(),
        title: `You received a suggestion to log an accomplishment`,
        assignedToken: suggestion.user.token,
        suggestedEntry: suggestion,
        type: TaskType.SUGGESTED_ENTRY,
        organizationToken: suggestion.user.organizationToken,
        completedDate: impact ? impact.createdDate : null,
        createdDate: suggestion.createdDate,
        updatedDate: suggestion.updatedDate,
      });
      tasks.push(task);
    }
    await taskRepository.save(tasks);
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
