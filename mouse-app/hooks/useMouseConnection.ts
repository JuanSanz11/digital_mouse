import { useCallback } from 'react';
import { useMouseSocket } from './useMouseSocket';

export function useMouseConnection() {
  const socket = useMouseSocket();

  const connect = useCallback((targetIp?: string) => {
    if (targetIp) socket.connect(targetIp);
  }, [socket]);

  const disconnect = useCallback(() => {
    socket.disconnect();
  }, [socket]);

  return {
    connect,
    disconnect,
    status: socket.status,
    ipAddress: socket.ipAddress,
    sendCommand: socket.sendCommand,
  };
}
