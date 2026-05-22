import { Server as SocketServer } from 'socket.io';
import type { SocketQueueUpdate } from '@frx-shield/shared';

let io: SocketServer | null = null;

export function setSocketServer(server: SocketServer) {
  io = server;
}

export function emitQueueUpdate(update: SocketQueueUpdate & { txHash?: string }) {
  io?.emit('queue:update', update);
}

export function emitTimerTick(pendingId: string, etaSeconds: number) {
  io?.emit('timer:tick', { pendingId, etaSeconds });
}

export function emitRiskResult(pendingId: string, payload: Record<string, unknown>) {
  io?.emit('risk:result', { pendingId, ...payload });
}

export function emitKillConfirmation(pendingId: string) {
  io?.emit('kill:confirmed', { pendingId });
}

export function emitHeldUpdate(payload: Record<string, unknown>) {
  io?.emit('held:update', payload);
}
