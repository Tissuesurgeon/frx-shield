'use client';

import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { API_BASE } from '@/lib/utils';
import { fetchHeldTransactions, type HeldTransaction } from '@/lib/api';

export function useHeldQueue(eoaAddress?: string) {
  const [transactions, setTransactions] = useState<HeldTransaction[]>([]);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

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

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    if (socket.connected) setConnected(true);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, []);

  useEffect(() => {
    if (!eoaAddress) return;
    fetchHeldTransactions(eoaAddress).then(setTransactions).catch(console.error);
  }, [eoaAddress]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !eoaAddress) return;

    const refresh = () => {
      fetchHeldTransactions(eoaAddress).then(setTransactions).catch(console.error);
    };

    socket.on('held:update', refresh);
    return () => {
      socket.off('held:update', refresh);
    };
  }, [eoaAddress]);

  return { transactions, connected, setTransactions };
}
