import { Injectable } from '@nestjs/common';
import { SessionUser } from '../auth/session-user';
import { AuthThrottlerGuard } from '../auth/throttle.guard';

export function geoLimit(): number {
  return Number.parseInt(process.env.GEO_THROTTLE_LIMIT ?? '20', 10);
}

@Injectable()
export class GeoThrottlerGuard extends AuthThrottlerGuard {
  protected getTracker(req: Record<string, unknown>): Promise<string> {
    const user = req.user as SessionUser | undefined;
    return user ? Promise.resolve(`user:${user.id}`) : super.getTracker(req);
  }
}
