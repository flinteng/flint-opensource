import { OneOnOneRelationship } from '@backend/one-on-one/one-on-one-relationship.entity';
import { OneOnOne } from '@backend/one-on-one/one-on-one.entity';
import { OrganizationToken, UserToken } from '@shared/types';
import { MigrationInterface, QueryRunner, Repository } from 'typeorm';

export class BackfillOneOnOneRelationships1715707458049
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const oneOnOneRepository = queryRunner.manager.getRepository(OneOnOne);
    const relationshipRepository =
      queryRunner.manager.getRepository(OneOnOneRelationship);
    const allOneOnOnes = await oneOnOneRepository.find();
    for (const oneOnOne of allOneOnOnes) {
      await getOrCreateRelationship(
        oneOnOne.ownerUserToken,
        oneOnOne.counterpartUserToken,
        oneOnOne.organizationToken,
        relationshipRepository,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {}
}

async function getOrCreateRelationship(
  userToken1: UserToken,
  userToken2: UserToken,
  organizationToken: OrganizationToken,
  relationshipRepository: Repository<OneOnOneRelationship>,
) {
  let relationship = await relationshipRepository.findOne({
    where: [
      {
        ownerUserToken: userToken1,
        counterpartUserToken: userToken2,
      },
      {
        ownerUserToken: userToken2,
        counterpartUserToken: userToken1,
      },
    ],
    relations: {
      counterpartUser: true,
      ownerUser: true,
    },
  });
  if (!relationship) {
    const token = OneOnOneRelationship.generateToken();
    await relationshipRepository.insert({
      token,
      organizationToken,
      ownerUserToken: userToken1,
      counterpartUserToken: userToken2,
    });
    relationship = await relationshipRepository.findOne({
      where: { token },
      relations: {
        counterpartUser: true,
        ownerUser: true,
      },
    });
  }

  return relationship;
}
