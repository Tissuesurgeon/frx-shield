'use client';

import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { PendingTransactionDto } from '@frx-shield/shared';
import { API_BASE } from '@/lib/utils';
import { fetchPendingTransactions } from '@/lib/api';

export function useShieldQueue(smartAccountAddress?: string) {
  const [transactions, setTransactions] = useState<
    (PendingTransactionDto & { etaSeconds?: number; userOpHash?: string })[]
  >([]);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  // Single socket for the dashboard session — do not disconnect when smart account changes.
  useEffect(() => {
    const socket = io(API_BASE, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
    });
    socketRef.current = socket;

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onConnectError = (err: Error) => {
      console.warn('[socket] connect error', err.message);
      setConnected(false);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);

    if (socket.connected) {
      setConnected(true);
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, []);

  useEffect(() => {
    if (!smartAccountAddress) return;
    fetchPendingTransactions(smartAccountAddress).then(setTransactions).catch(console.error);
  }, [smartAccountAddress]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !smartAccountAddress) return;

    const refresh = () => {
      fetchPendingTransactions(smartAccountAddress).then(setTransactions).catch(console.error);
    };

    const onTimerTick = (payload: { pendingId: string; etaSeconds: number }) => {
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.pendingId === payload.pendingId ? { ...tx, etaSeconds: payload.etaSeconds } : tx,
        ),
      );
    };

    socket.on('queue:update', refresh);
    socket.on('risk:result', refresh);
    socket.on('kill:confirmed', refresh);
    socket.on('timer:tick', onTimerTick);

    return () => {
      socket.off('queue:update', refresh);
      socket.off('risk:result', refresh);
      socket.off('kill:confirmed', refresh);
      socket.off('timer:tick', onTimerTick);
    };
  }, [smartAccountAddress]);

  return { transactions, connected, setTransactions };
}

export function useCountdownSynced(executableAt?: string, serverEta?: number) {
  const [eta, setEta] = useState(serverEta ?? 0);

  useEffect(() => {
    if (serverEta !== undefined) setEta(serverEta);
  }, [serverEta]);

  useEffect(() => {
    if (!executableAt) return;
    const tick = () => {
      const seconds = Math.max(0, Math.floor((new Date(executableAt).getTime() - Date.now()) / 1000));
      setEta(seconds);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [executableAt]);

  return eta;
}
