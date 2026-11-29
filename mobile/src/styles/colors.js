// colors.js
// Shared color constants for the LoopIn app.
// Using these instead of hard-coding colors in each component makes
// it easy to maintain a consistent look across all screens.

const colors = {
  // Primary brand color — deep navy blue
  primary: '#1A237E',

  // Slightly lighter shade for headers and buttons
  primaryLight: '#3949AB',

  // Accent color for highlights
  accent: '#7C4DFF',

  // Background colors
  background: '#F5F5F5',
  white: '#FFFFFF',

  // Message bubble colors
  sentBubble: '#3949AB',     // outgoing messages — blue
  receivedBubble: '#FFFFFF', // incoming messages — white

  // Text colors
  textDark: '#1A1A2E',
  textLight: '#FFFFFF',
  textGray: '#757575',
  textSubtle: '#9E9E9E',

  // Status colors
  online: '#4CAF50',
  offline: '#BDBDBD',
  error: '#F44336',
  warning: '#FF9800',

  // Input field
  inputBorder: '#C5CAE9',
  inputBackground: '#FAFAFA',

  // Sending status
  statusSending: '#9E9E9E',
  statusSent: '#4CAF50',
  statusFailed: '#F44336',

  // Unread badge
  unreadBadge: '#FF5722',

  // Dividers and borders
  border: '#E8EAF6',
};

export default colors;
