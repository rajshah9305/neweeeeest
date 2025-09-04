import { useEffect, useState, useCallback } from 'react';
import { websocketManager } from '@/lib/websocket';

export function useWebSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<any>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const handleMessage = useCallback((data: any) => {
    setLastMessage(data);
    setConnectionError(null);
  }, []);

  const handleConnection = useCallback((connected: boolean) => {
    setIsConnected(connected);
    if (!connected) {
      setConnectionError('Connection lost');
    } else {
      setConnectionError(null);
    }
  }, []);

  const sendMessage = useCallback((data: any) => {
    try {
      websocketManager.send(data);
    } catch (error) {
      console.error('Failed to send WebSocket message:', error);
      setConnectionError('Failed to send message');
    }
  }, []);

  useEffect(() => {
    // Add handlers
    websocketManager.addMessageHandler(handleMessage);
    websocketManager.addConnectionHandler(handleConnection);

    // Connect if not already connected
    if (!websocketManager.isConnected()) {
      websocketManager.connect();
    } else {
      setIsConnected(true);
    }

    // Cleanup
    return () => {
      websocketManager.removeMessageHandler(handleMessage);
      websocketManager.removeConnectionHandler(handleConnection);
    };
  }, [handleMessage, handleConnection]);

  return {
    isConnected,
    lastMessage,
    connectionError,
    sendMessage,
    reconnect: () => {
      websocketManager.disconnect();
      websocketManager.connect();
    }
  };
}
