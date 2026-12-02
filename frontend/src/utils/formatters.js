/**
 * Format number as Philippine Peso currency
 * @param {number} amount - The amount to format
 * @returns {string} Formatted currency string (e.g., "₱1,234")
 */
export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined) return '₱0';
  
  const num = parseFloat(amount);
  if (isNaN(num)) return '₱0';
  
  return '₱' + num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
};

/**
 * Format percentage with sign
 * @param {number} value - The percentage value
 * @returns {string} Formatted percentage string (e.g., "+12%" or "-5%")
 */
export const formatPercentage = (value) => {
  if (value === null || value === undefined || isNaN(value)) return '0%';
  
  const num = parseFloat(value);
  const sign = num > 0 ? '+' : '';
  
  return `${sign}${num.toFixed(1)}%`;
};

/**
 * Calculate percentage change between two values
 * @param {number} current - Current value
 * @param {number} previous - Previous value
 * @returns {number} Percentage change
 */
export const calculatePercentageChange = (current, previous) => {
  if (!previous || previous === 0) return 0;
  
  const currentNum = parseFloat(current) || 0;
  const previousNum = parseFloat(previous) || 0;
  
  return ((currentNum - previousNum) / previousNum) * 100;
};

/**
 * Format large numbers with K, M suffixes
 * @param {number} num - The number to format
 * @returns {string} Formatted number (e.g., "1.5K", "2.3M")
 */
export const formatLargeNumber = (num) => {
  if (num === null || num === undefined) return '0';
  
  const number = parseFloat(num);
  if (isNaN(number)) return '0';
  
  if (number >= 1000000) {
    return (number / 1000000).toFixed(1) + 'M';
  }
  if (number >= 1000) {
    return (number / 1000).toFixed(1) + 'K';
  }
  return number.toString();
};

/**
 * Get trend direction from percentage
 * @param {number} percentage - The percentage value
 * @returns {string} 'up', 'down', or 'neutral'
 */
export const getTrendDirection = (percentage) => {
  if (percentage > 0) return 'up';
  if (percentage < 0) return 'down';
  return 'neutral';
};

/**
 * Get color class based on trend
 * @param {number} percentage - The percentage value
 * @param {boolean} inverse - If true, negative is good (for expenses)
 * @returns {string} CSS class name
 */
export const getTrendColor = (percentage, inverse = false) => {
  const isPositive = percentage > 0;
  const isNegative = percentage < 0;
  
  if (inverse) {
    if (isPositive) return 'trend-down';
    if (isNegative) return 'trend-up';
  } else {
    if (isPositive) return 'trend-up';
    if (isNegative) return 'trend-down';
  }
  
  return 'trend-neutral';
};
