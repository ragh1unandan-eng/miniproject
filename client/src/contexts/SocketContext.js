import React, { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const useSocket = () => {
  const context = useContext(SocketContext);
  // Return null if context is not available (instead of throwing)
  // This allows components to check if socket is available
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const { user, loading } = useAuth();

  useEffect(() => {
    // Only create socket if user is loaded and exists
    if (!loading && user) {
      try {
        // For Socket.IO, use the current origin since nginx proxies /socket.io/ to backend
        // Socket.IO will automatically use the correct protocol (ws/wss) based on the page protocol
        const newSocket = io({
          transports: ['websocket', 'polling'],
          path: '/socket.io/',
          autoConnect: true,
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionAttempts: 5,
        });

        newSocket.on('connect', () => {
          console.log('Socket connected');
        });

        newSocket.on('disconnect', () => {
          console.log('Socket disconnected');
        });

        newSocket.on('connect_error', (error) => {
          console.error('Socket connection error:', error);
        });

        setSocket(newSocket);

        return () => {
          if (newSocket) {
            newSocket.close();
          }
        };
      } catch (error) {
        console.error('Error creating socket:', error);
      }
    } else if (!loading && !user) {
      // Clean up socket if user logs out
      if (socket) {
        socket.close();
        setSocket(null);
      }
    }
  }, [user, loading]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

