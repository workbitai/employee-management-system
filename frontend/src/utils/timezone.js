/**
 * Timezone utility to consistently show Indian Standard Time (IST)
 * All times in the app should display in IST regardless of user's location
 */

/**
 * Convert UTC datetime to IST and format as time string
 * @param {string|Date} utcTime - UTC datetime
 * @returns {string} Formatted time in IST (e.g., "10:30:45 AM")
 */
export const toISTTimeString = (utcTime) => {
  if (!utcTime) return '-';
  
  const date = new Date(utcTime);
  
  // IST is UTC + 5:30
  const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
  const istDate = new Date(date.getTime() + istOffset);
  
  // Format as time string
  const hours = istDate.getUTCHours();
  const minutes = istDate.getUTCMinutes();
  const seconds = istDate.getUTCSeconds();
  
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  
  const minuteStr = minutes.toString().padStart(2, '0');
  const secondStr = seconds.toString().padStart(2, '0');
  
  return `${hour12}:${minuteStr}:${secondStr} ${period}`;
};

/**
 * Convert UTC datetime to IST and format as date string
 * @param {string|Date} utcTime - UTC datetime
 * @returns {string} Formatted date in IST (e.g., "November 7, 2025")
 */
export const toISTDateString = (utcTime) => {
  if (!utcTime) return '-';
  
  const date = new Date(utcTime);
  
  // IST is UTC + 5:30
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istDate = new Date(date.getTime() + istOffset);
  
  // Format as date string in IST
  const options = { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Kolkata' };
  return istDate.toLocaleDateString('en-IN', options);
};

/**
 * Convert UTC datetime to IST and format as full datetime string
 * @param {string|Date} utcTime - UTC datetime
 * @returns {string} Formatted datetime in IST (e.g., "November 7, 2025, 10:30:45 AM")
 */
export const toISTDateTimeString = (utcTime) => {
  if (!utcTime) return '-';
  
  const date = new Date(utcTime);
  
  // IST is UTC + 5:30
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istDate = new Date(date.getTime() + istOffset);
  
  // Format using IST timezone
  const options = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata'
  };
  
  return istDate.toLocaleString('en-IN', options);
};

/**
 * Convert UTC datetime to IST and format as short time (no seconds)
 * @param {string|Date} utcTime - UTC datetime
 * @returns {string} Formatted time in IST (e.g., "10:30 AM")
 */
export const toISTTimeStringShort = (utcTime) => {
  if (!utcTime) return '-';
  
  const date = new Date(utcTime);
  
  // IST is UTC + 5:30
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istDate = new Date(date.getTime() + istOffset);
  
  const hours = istDate.getUTCHours();
  const minutes = istDate.getUTCMinutes();
  
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  const minuteStr = minutes.toString().padStart(2, '0');
  
  return `${hour12}:${minuteStr} ${period}`;
};

/**
 * Get current IST date
 * @returns {Date} Current date in IST
 */
export const getCurrentISTDate = () => {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  return new Date(now.getTime() + istOffset);
};

