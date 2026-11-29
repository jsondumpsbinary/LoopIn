// Shared color palette for LoopIn.
// Primary theme uses deep navy / indigo paired with clean light chat surfaces.

const colors = {
  // Brand & Header colors
  primaryDark: '#1E1B4B',     // Deep navy-indigo for headers & login backdrop
  primary: '#4F46E5',         // Student-friendly vibrant indigo for buttons & outgoing bubbles
  primaryLight: '#EEF2FF',    // Soft indigo tint for badges and highlights
  accent: '#0EA5E9',          // Secondary sky blue accent

  // Screen & Card backgrounds
  background: '#F4F6FB',      // Light cool gray background for lists and chat room
  surface: '#FFFFFF',         // Pure white cards, inputs, and incoming bubbles
  surfaceMuted: '#F1F5F9',    // Subtle input/pill fill

  // Text colors
  textPrimary: '#0F172A',     // Dark slate for main content
  textSecondary: '#475569',   // Medium slate for previews and labels
  textMuted: '#94A3B8',       // Muted gray for timestamps and placeholders
  textOnPrimary: '#FFFFFF',   // White text on dark/indigo backgrounds

  // Borders & Dividers
  border: '#E2E8F0',

  // Status indicators
  online: '#10B981',          // Green online dot and connected indicator
  offline: '#94A3B8',         // Gray offline indicator
  warning: '#F59E0B',         // Amber for reconnecting / sending states
  error: '#DC2626',           // Red for validation errors and failed messages
  errorBg: '#FEF2F2',         // Soft red background for error banners
  successBg: '#ECFDF5',       // Soft green background for connected banner
};

export default colors;
