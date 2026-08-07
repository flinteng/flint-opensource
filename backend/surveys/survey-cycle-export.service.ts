import { BadRequestException, Injectable } from '@nestjs/common';
import { SurveyCycleToken } from '@shared/surveys';
import { OrganizationToken, UserToken } from '@shared/types';
import { format } from 'date-fns';
import MemoryStream from 'memorystream';
import { Readable } from 'stream';
import { Equal } from 'typeorm';

import { exportSurveyParticipant } from './export-survey-cycle';
import { SurveyCyclesService } from './survey-cycles.service';

@Injectable()
export class SurveyCycleExportService {
  constructor(private readonly surveyCyclesService: SurveyCyclesService) {}

  async generateParticipantExport(
    surveyCycleToken: SurveyCycleToken,
    participantUserToken: UserToken,
  ): Promise<IFileInfo> {
    const cycle = await this.surveyCyclesService.getCycleDetails(
      surveyCycleToken,
      true,
      true,
      true,
    );
    if (!cycle) {
      throw new BadRequestException();
    }

    const participant = cycle.participants.find(
      (p) => p.userToken === participantUserToken,
    );
    if (!participant) {
      throw new BadRequestException();
    }

    const stream = new MemoryStream();
    await exportSurveyParticipant(
      cycle,
      participant.user,
      participant.responses ?? [],
      stream,
    );

    const filename = `${participant.user.name}-${cycle.name}.pdf`;
    return { name: filename, stream };
  }

  async generateAllRunsExports(
    surveyCycleToken: SurveyCycleToken,
    organizationToken: OrganizationToken,
  ): Promise<IFolderFileInfo[]> {
    const baseCycle = await this.surveyCyclesService.findOne({
      where: {
        token: Equal(surveyCycleToken),
        organizationToken: Equal(organizationToken),
      },
    });
    if (!baseCycle?.correlationToken || baseCycle.anonymous) {
      throw new BadRequestException();
    }

    const cycles =
      await this.surveyCyclesService.findAllEndedByCorrelationToken(
        baseCycle.correlationToken,
        organizationToken,
      );

    // Build map: userToken → { userName, participantsByCycleToken }
    const participantMap = new Map<
      UserToken,
      {
        userName: string;
        cycleEntries: Array<{
          cycle: (typeof cycles)[0];
          userToken: UserToken;
        }>;
      }
    >();

    for (const cycle of cycles) {
      for (const participant of cycle.participants) {
        if (!participantMap.has(participant.userToken)) {
          participantMap.set(participant.userToken, {
            userName: participant.user.name,
            cycleEntries: [],
          });
        }
        participantMap.get(participant.userToken).cycleEntries.push({
          cycle,
          userToken: participant.userToken,
        });
      }
    }

    const results: IFolderFileInfo[] = [];
    for (const { userName, cycleEntries } of participantMap.values()) {
      for (const { cycle, userToken } of cycleEntries) {
        const participant = cycle.participants.find(
          (p) => p.userToken === userToken,
        );
        if (!participant?.responses?.length) continue;

        const stream = new MemoryStream();
        await exportSurveyParticipant(
          cycle,
          participant.user,
          participant.responses ?? [],
          stream,
        );

        const dateStr = format(new Date(cycle.startedDate), 'yyyyMMdd');
        results.push({
          folder: userName,
          name: `${userName}-${cycle.name}-${dateStr}.pdf`,
          stream,
        });
      }
    }

    return results;
  }
}

export interface IFileInfo {
  name: string;
  stream: Readable;
}

export interface IFolderFileInfo {
  folder: string;
  name: string;
  stream: Readable;
}
