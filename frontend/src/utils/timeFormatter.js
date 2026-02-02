/**
 * CENTRALIZED TIME FORMATTING UTILITY
 * 
 * This utility provides consistent time formatting across the entire application.
 * All time displays should use functions from this file to ensure consistency.
 * 
 * Format: H:M:S (Hours:Minutes:Seconds)
 * 
 * Usage:
 *   import { formatTimeFromHours, formatTimeFromSeconds } from '@/utils/timeFormatter';
 *   
 *   formatTimeFromHours(2.5)  // "2:30:00"
 *   formatTimeFromHours(1.75) // "1:45:00"
 *   formatTimeFromSeconds(5400) // "1:30:00"
 */

/**
 * Convert decimal hours to H:M:S format string
 * @param {number} decimalHours - Time in decimal hours (e.g., 2.5 = 2 hours 30 minutes)
 * @param {boolean} includeSeconds - Whether to include seconds in output (default: true)
 * @returns {string} Formatted time string like "2:30:00" or "2:30"
 * 
 * Examples:
 *   formatTimeFromHours(0)      // "0:00:00"
 *   formatTimeFromHours(2.5)    // "2:30:00"
 *   formatTimeFromHours(1.75)   // "1:45:00"
 *   formatTimeFromHours(8.5)    // "8:30:00"
 *   formatTimeFromHours(9.25)   // "9:15:00"
 */
export const formatTimeFromHours = (decimalHours, includeSeconds = true) => {
  // Handle null, undefined, or NaN
  if (decimalHours === null || decimalHours === undefined || isNaN(decimalHours)) {
    return includeSeconds ? '0:00:00' : '0:00';
  }
  
  // Ensure it's a number
  const hours = Number(decimalHours);
  
  // Handle negative values
  if (hours < 0) {
    return includeSeconds ? '0:00:00' : '0:00';
  }
  
  // Extract hours, minutes, and seconds
  const totalSeconds = Math.round(hours * 3600); // Convert to total seconds (rounded)
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  
  // Format with leading zeros
  if (includeSeconds) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  } else {
    return `${h}:${String(m).padStart(2, '0')}`;
  }
};

/**
 * Convert seconds to H:M:S format string
 * @param {number} totalSeconds - Time in seconds
 * @param {boolean} includeSeconds - Whether to include seconds in output (default: true)
 * @returns {string} Formatted time string like "1:30:00" or "1:30"
 * 
 * Examples:
 *   formatTimeFromSeconds(0)    // "0:00:00"
 *   formatTimeFromSeconds(3600) // "1:00:00"
 *   formatTimeFromSeconds(5400) // "1:30:00"
 */
export const formatTimeFromSeconds = (totalSeconds, includeSeconds = true) => {
  if (totalSeconds === null || totalSeconds === undefined || isNaN(totalSeconds)) {
    return includeSeconds ? '0:00:00' : '0:00';
  }
  
  const seconds = Number(totalSeconds);
  if (seconds < 0) {
    return includeSeconds ? '0:00:00' : '0:00';
  }
  
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  
  if (includeSeconds) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  } else {
    return `${h}:${String(m).padStart(2, '0')}`;
  }
};

/**
 * Parse H:M:S format string back to decimal hours
 * @param {string} timeString - Time string in H:M:S or H:M format
 * @returns {number} Decimal hours
 * 
 * Examples:
 *   parseTimeToHours("2:30:00") // 2.5
 *   parseTimeToHours("1:45:00") // 1.75
 *   parseTimeToHours("9:00")    // 9.0
 */
export const parseTimeToHours = (timeString) => {
  if (!timeString || typeof timeString !== 'string') {
    return 0;
  }
  
  const parts = timeString.split(':').map(Number);
  if (parts.length < 2) {
    return 0;
  }
  
  const hours = parts[0] || 0;
  const minutes = parts[1] || 0;
  const seconds = parts[2] || 0;
  
  return hours + (minutes / 60) + (seconds / 3600);
};

/**
 * Get hours, minutes, seconds as separate values from decimal hours
 * @param {number} decimalHours - Time in decimal hours
 * @returns {object} Object with h, m, s properties
 * 
 * Example:
 *   getTimeComponents(2.5) // { h: 2, m: 30, s: 0 }
 */
export const getTimeComponents = (decimalHours) => {
  if (decimalHours === null || decimalHours === undefined || isNaN(decimalHours)) {
    return { h: 0, m: 0, s: 0 };
  }
  
  const hours = Number(decimalHours);
  if (hours < 0) {
    return { h: 0, m: 0, s: 0 };
  }
  
  const totalSeconds = Math.round(hours * 3600);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  
  return { h, m, s };
};

/**
 * Format time for display (compact format without seconds)
 * Used for cards and summary displays
 * @param {number} decimalHours - Time in decimal hours
 * @returns {string} Formatted time like "2:30"
 */
export const formatTimeCompact = (decimalHours) => {
  return formatTimeFromHours(decimalHours, false);
};

export const formatTimeHHMM = (decimalHours) => {
  if (decimalHours === null || decimalHours === undefined || isNaN(decimalHours)) {
    return '00:00';
  }

  const hours = Number(decimalHours);
  if (hours < 0) {
    return '00:00';
  }

  const totalSeconds = Math.round(hours * 3600);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);

  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/**
 * Format time for detailed display (with seconds)
 * Used for timer displays and detailed views
 * @param {number} decimalHours - Time in decimal hours
 * @returns {string} Formatted time like "2:30:00"
 */
export const formatTimeDetailed = (decimalHours) => {
  return formatTimeFromHours(decimalHours, true);
};

/**
 * Calculate total time from array of time entries
 * @param {Array} entries - Array of objects with 'duration' property in decimal hours
 * @param {Object} liveDurations - Optional object with live timer durations {timerId: hours}
 * @returns {number} Total time in decimal hours
 */
export const calculateTotalTime = (entries = [], liveDurations = {}) => {
  let total = 0;
  
  entries.forEach(entry => {
    if (entry.status === 'running' && liveDurations[entry.id] !== undefined) {
      total += liveDurations[entry.id];
    } else {
      total += entry.duration || 0;
    }
  });
  
  return total;
};

/**
 * Format total time with live timer updates
 * @param {Array} entries - Array of timer entries
 * @param {Object} liveDurations - Live timer durations
 * @param {boolean} includeSeconds - Whether to include seconds
 * @returns {string} Formatted time string
 */
export const formatTotalTime = (entries = [], liveDurations = {}, includeSeconds = true) => {
  const total = calculateTotalTime(entries, liveDurations);
  return formatTimeFromHours(total, includeSeconds);
};

