import { randomUUID } from 'node:crypto'
import { TurnGuard } from '../guard.ts'

export const roomLifetime = 20 * 60 * 1000

// Only the server supplies the identity and lifetime of a connected room.
export class RoomGuard extends TurnGuard {
  constructor(now = () => performance.now()) {
    const expires = now() + roomLifetime
    super(randomUUID, () => now() >= expires)
  }
}
