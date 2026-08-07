import { OneOnOne } from '@backend/one-on-one/one-on-one.entity';
import { sortBy } from 'lodash';
import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneBackfillSortingAgain1715094576046
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const oneOnOneRepository = queryRunner.manager.getRepository(OneOnOne);
    const oneOnOnes = await oneOnOneRepository.find({
      relations: ['agenda', 'actionItems'],
    });
    for (const oneOnOne of oneOnOnes) {
      oneOnOne.sortedAgenda = sortBy(oneOnOne.agenda, 'position').map(
        (item) => item.token,
      );
      oneOnOne.sortedActionItems = sortBy(oneOnOne.actionItems, 'position').map(
        (item) => item.token,
      );
    }
    await oneOnOneRepository.save(oneOnOnes);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed
  }
}
