import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('.well-known/microsoft-identity-association.json')
  getMicrosoftIdentifyConfig() {
    return {
      associatedApplications: [
        {
          applicationId: process.env.MICROSOFT_CLIENT_ID,
        },
      ],
    };
  }
}
