import { AlignmentConfiguration } from '@backend/alignment/alignment_configuration.entity';
import { AlignmentEnrollment } from '@backend/alignment/alignment_enrollment.entity';
import { AlignmentIndicator } from '@backend/alignment/alignment_indicator.entity';
import { Group } from '@backend/groups/group.entity';
import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignmentEnrollmentBackfill1720627573322
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const configurationRepository = queryRunner.manager.getRepository(
      AlignmentConfiguration,
    );
    const enrollmentRepository =
      queryRunner.manager.getRepository(AlignmentEnrollment);
    const groupRepository = queryRunner.manager.getRepository(Group);
    const indicatorRepository =
      queryRunner.manager.getRepository(AlignmentIndicator);

    const allConfigurations = await configurationRepository.find();
    for (const configuration of allConfigurations) {
      const group = await groupRepository.findOne({
        where: {
          token: configuration.groupToken,
          organizationToken: configuration.organizationToken,
        },
        relations: {
          includedUsers: true,
        },
      });

      const enrollments = [];
      for (const user of group.includedUsers) {
        const firstIndicator = await indicatorRepository.findOne({
          where: {
            userToken: user.token,
            organizationToken: user.organizationToken,
          },
          order: {
            createdDate: 'ASC',
          },
        });

        enrollments.push(
          enrollmentRepository.create({
            token: AlignmentEnrollment.generateToken(),
            organizationToken: user.organizationToken,
            configuration: { token: configuration.token },
            user,
            enrolledAt: firstIndicator.createdDate ?? new Date(),
            isWelcomeSent: false,
          }),
        );
      }
      enrollmentRepository.save(enrollments);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
