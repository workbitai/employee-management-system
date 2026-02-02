import { useState, useEffect, useRef } from 'react';
import api from '../api';

/**
 * Custom hook to get server time and make calculations independent of system time changes
 * Useful for timer calculations when system time can be changed (e.g., game testing)
 */
export const useServerTime = () => {
  const [serverTimeOffset, setServerTimeOffset] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const serverTimeRef = useRef(null);

  // Fetch server time to calculate offset (immediate fetch, no delay)
  const fetchServerTime = async () => {
    try {
      const clientTimeBeforeRequest = Date.now();
      const response = await api.get('/api/time/now');
      const clientTimeAfterRequest = Date.now();
      const networkLatency = (clientTimeAfterRequest - clientTimeBeforeRequest) / 2;
      
      const serverTime = new Date(response.data.server_time).getTime();
      const estimatedServerTime = serverTime + networkLatency;
      const currentClientTime = clientTimeAfterRequest;
      const offset = estimatedServerTime - currentClientTime;
      
      setServerTimeOffset(offset);
      serverTimeRef.current = { serverTime: estimatedServerTime, clientTime: currentClientTime };
      setIsReady(true);
      
      console.log('🕐 Server time synced. Offset:', offset, 'ms');
      return true;
    } catch (error) {
      console.error('Failed to fetch server time:', error);
      // Fallback to client time if server time fetch fails
      setServerTimeOffset(0);
      serverTimeRef.current = null;
      setIsReady(true); // Still mark as ready to avoid blocking
      return false;
    }
  };

  // Get current server time based on offset (handles system time changes)
  const getServerTime = () => {
    if (serverTimeRef.current) {
      const currentClientTime = Date.now();
      const elapsed = currentClientTime - serverTimeRef.current.clientTime;
      
      // Detect system time jump (if elapsed is negative or too large, system time changed)
      const maxExpectedElapsed = 35000; // 35 seconds (slightly more than 30 second sync interval)
      if (elapsed < 0 || elapsed > maxExpectedElapsed) {
        // System time changed significantly - re-sync immediately
        console.warn('⚠️ System time jump detected, re-syncing server time...');
        fetchServerTime();
        // Return last known server time as fallback
        return serverTimeRef.current.serverTime + (elapsed > 0 ? maxExpectedElapsed : 1000);
      }
      
      return serverTimeRef.current.serverTime + elapsed;
    }
    return Date.now() + serverTimeOffset;
  };

  // Fetch server time immediately on mount (no delay)
  useEffect(() => {
    // Fetch immediately - don't wait
    fetchServerTime();
    // Sync server time every 30 seconds to account for clock drift
    const syncInterval = setInterval(fetchServerTime, 30000);
    return () => clearInterval(syncInterval);
  }, []);

  // Get server date (YYYY-MM-DD format) - for attendance and date-based operations
  const getServerDate = () => {
    const serverTime = getServerTime();
    const istOffset = 5.5 * 60 * 60 * 1000;
    return new Date(serverTime + istOffset).toISOString().split('T')[0];
  };

  return {
    getServerTime,
    getServerDate,
    fetchServerTime,
    serverTimeOffset,
    isReady
  };
};

