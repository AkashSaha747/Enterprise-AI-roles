import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

export const useSocket = () => {
  const socketRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    socketRef.current = io(SOCKET_URL, {
      auth: { token: `Bearer ${token}` },
      transports: ['websocket'],
    });

    socketRef.current.on('connect', () => {
      console.log('Socket connected');
    });

    socketRef.current.on('connect_error', (err) => {
      console.log('Socket connection error:', err.message);
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  const joinRoom = useCallback((room) => {
    socketRef.current?.emit(`join:${room.split(':')[0]}`, room.split(':')[1]);
  }, []);

  const leaveRoom = useCallback((room) => {
    socketRef.current?.emit(`leave:${room.split(':')[0]}`, room.split(':')[1]);
  }, []);

  const onEvent = useCallback((event, callback) => {
    socketRef.current?.on(event, callback);
    return () => socketRef.current?.off(event, callback);
  }, []);

  return { socket: socketRef.current, joinRoom, leaveRoom, onEvent };
};
