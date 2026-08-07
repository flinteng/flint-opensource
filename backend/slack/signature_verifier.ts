import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import crypto from 'crypto';
import timeSafeCompare from 'tsscmp';

export interface VerificationPayload {
  signature: string;
  timestampSec: number;
  body: string;
}

@Injectable()
export class SignatureVerifier {
  constructor(private readonly configService: ConfigService) {}

  verify({ signature, timestampSec, body }: VerificationPayload): boolean {
    if (Number.isNaN(timestampSec)) {
      return false;
    }
    const signingSecret = this.configService.getOrThrow<string>(
      'SLACK_SIGNING_SECRET',
    );

    const fiveMinutesAgo = Math.floor(Date.now() / 1000) - 60 * 5;
    // Prevent replay attacks by making sure requests are not too old.
    if (timestampSec < fiveMinutesAgo) {
      return false;
    }

    const hmac = crypto.createHmac('sha256', signingSecret);
    const [version, receivedHash] = signature.split('=');
    hmac.update(`${version}:${timestampSec}:${body}`);
    const computedHash = hmac.digest('hex');

    if (!receivedHash || !timeSafeCompare(receivedHash, computedHash)) {
      return false;
    }

    return true;
  }
}
