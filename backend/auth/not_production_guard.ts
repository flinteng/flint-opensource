import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class NotProductionGuard {
  constructor(private readonly configService: ConfigService) {}

  async canActivate() {
    return this.configService.get('NODE_ENV') !== 'production';
  }
}
