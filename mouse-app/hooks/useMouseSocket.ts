import { useState, useEffect, useRef, useCallback } from 'react';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export function useMouseSocket() {
  const [ipAddress, setIpAddress] = useState<string>('');
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<any>(null);
  const currentIpRef = useRef<string>('');

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (wsRef.current) {
      // Temporarily remove close listener to avoid loop during intentional disconnects
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
    setStatus('disconnected');
  }, []);

  const connect = useCallback((targetIp: string) => {
    disconnect();
    
    if (!targetIp) return;
    
    currentIpRef.current = targetIp;
    setIpAddress(targetIp);
    setStatus('connecting');
    
    const wsUrl = `ws://${targetIp.trim()}:8765`;
    
    try {
      const socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      socket.onopen = () => {
        if (currentIpRef.current === targetIp) {
          setStatus('connected');
        }
      };

      socket.onclose = () => {
        if (currentIpRef.current === targetIp) {
          setStatus('disconnected');
          // Trigger automatic reconnect loop
          reconnectTimeoutRef.current = setTimeout(() => {
            connect(targetIp);
          }, 3000);
        }
      };

      socket.onerror = () => {
        if (wsRef.current) {
          wsRef.current.close();
        }
      };
    } catch (error) {
      setStatus('disconnected');
      reconnectTimeoutRef.current = setTimeout(() => {
        connect(targetIp);
      }, 3000);
    }
  }, [disconnect]);

  const sendCommand = useCallback((command: { type: string; [key: string]: any }) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify(command));
      } catch (err) {
        // Suppress writing errors to keep tracking smooth
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, []);

  return {
    connect,
    disconnect,
    status,
    ipAddress,
    sendCommand
  };
}
