import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { useAuth } from './AuthContext';

import api from '../api';

const WebSocketContext = createContext();

export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocket must be used within WebSocketProvider');
  }
  return context;
};

export const WebSocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [ws, setWs] = useState(null);
  const [messages, setMessages] = useState([]);
  const [presenceMap, setPresenceMap] = useState({});
  const reconnectTimeout = useRef(null);

  useEffect(() => {
    if (user) {
      connectWebSocket();
    }

    return () => {
      if (ws) {
        ws.close();
      }
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
    };
  }, [user]);

  const connectWebSocket = () => {
    if (!user) return;

    // Use active API base URL or env variable or localhost fallback
    const backendUrl = api.defaults.baseURL || process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";
    const wsProtocol = backendUrl.startsWith("https") ? "wss:" : "ws:";
    const wsUrl = backendUrl.replace(/^https?:/, wsProtocol) + "/ws/" + user.id;

    const websocket = new WebSocket(wsUrl);

    websocket.onopen = () => {
      console.log('WebSocket connected');
      setWs(websocket);
      // Send presence update
      websocket.send(JSON.stringify({ type: 'presence', status: 'online' }));
    };

    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log('📩 WebSocket message received:', data);
      console.log('📊 Message type:', data.type);
      console.log('📦 Message data:', data);
      
      if (data.type === 'dm_message') {
        // Direct message - add to messages array
        console.log('💬 DM message detected, adding to messages');
        setMessages((prev) => [...prev, { ...data, type: 'dm_message' }]);
      } else if (data.type === 'stream_message') {
        // Stream/group message - add to messages array
        console.log('👥 Stream message detected, adding to messages');
        setMessages((prev) => [...prev, { ...data, type: 'stream_message' }]);
      } else if (data.type === 'new_message') {
        // Legacy format - keep for backward compatibility
        console.log('📨 Legacy message format detected');
        setMessages((prev) => [...prev, data.message]);
      } else if (data.type === 'notification') {
        // Handle notification message format: {type: "notification", data: {notification object}}
        console.log('🔔 NOTIFICATION detected:', data.data);
        setMessages((prev) => [...prev, { type: 'notification', notification: data.data }]);
      } else if (data.type === 'presence_update') {
        console.log('👤 Presence update:', data.user_id, data.status);
        setPresenceMap((prev) => ({
          ...prev,
          [data.user_id]: data.status
        }));
      } else if (data.type === 'typing') {
        // Typing indicator - pass through to components
        console.log('⌨️ Typing indicator:', data.user_id);
        setMessages((prev) => [...prev, { type: 'typing', ...data }]);
      } else {
        console.log('⚠️ Unknown message type:', data.type);
      }
    };

    websocket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    websocket.onclose = () => {
      console.log('WebSocket disconnected');
      setWs(null);
      // Attempt to reconnect after 5 seconds
      reconnectTimeout.current = setTimeout(() => {
        if (user) {
          connectWebSocket();
        }
      }, 5000);
    };
  };

  const sendMessage = (data) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  };

  return (
    <WebSocketContext.Provider value={{ ws, messages, presenceMap, sendMessage }}>
      {children}
    </WebSocketContext.Provider>
  );
};
