import { OrganizationsService } from '@backend/organizations/organizations.service';
import { Injectable } from '@nestjs/common';
import {
  AlignmentType,
  DEFAULT_JOURNAL_THRESHOLD_DAYS,
  IAlignmentSettings,
} from '@shared/alignment';
import { OrganizationToken } from '@shared/types';

@Injectable()
export class AlignmentSettingsService {
  constructor(private readonly organizationsService: OrganizationsService) {}

  async getSettings(organizationToken: OrganizationToken) {
    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );
    const settings: IAlignmentSettings = {
      journalAlignmentEnabled: organization.journalAlignmentEnabled,
      journalAlignmentThreshold:
        organization.journalAlignmentThreshold ??
        DEFAULT_JOURNAL_THRESHOLD_DAYS,
      oneOnOnesAlignmentEnabled: organization.oneOnOnesAlignmentEnabled,
    };
    return settings;
  }

  updateSettings(
    organizationToken: OrganizationToken,
    settings: IAlignmentSettings,
  ) {
    return this.organizationsService.update(organizationToken, {
      journalAlignmentEnabled: settings.journalAlignmentEnabled,
      journalAlignmentThreshold: settings.journalAlignmentThreshold,
      oneOnOnesAlignmentEnabled: settings.oneOnOnesAlignmentEnabled,
    });
  }

  async isEnabled(type: AlignmentType, organizationToken: OrganizationToken) {
    const settings = await this.getSettings(organizationToken);
    switch (type) {
      case AlignmentType.ACTIVE_JOURNAL:
        return settings.journalAlignmentEnabled;
      case AlignmentType.ACTIVE_ONE_ON_ONES:
        return settings.oneOnOnesAlignmentEnabled;
    }

    return true;
  }
}
