import { Platform, ViewStyle } from 'react-native';

export const WEB_CONTAINER_MAX_WIDTH = 1200;
export const WEB_FORM_MAX_WIDTH = 920;

export const webShadow: ViewStyle =
  Platform.OS === 'web'
    ? ({ boxShadow: '0 1px 2px rgba(16, 24, 40, 0.04)' } as any)
    : {
        shadowColor: '#101828',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
      };

export const webRaisedShadow: ViewStyle =
  Platform.OS === 'web'
    ? ({ boxShadow: '0 4px 12px rgba(16, 24, 40, 0.07)' } as any)
    : {
        shadowColor: '#101828',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.07,
        shadowRadius: 8,
        elevation: 2,
      };

export function webFocusStyle(focused: boolean, primaryColor = '#1D4ED8'): ViewStyle {
  if (!focused || Platform.OS !== 'web') return {};
  return {
    outlineStyle: 'solid',
    outlineWidth: 2,
    outlineColor: primaryColor,
    outlineOffset: 2,
  } as any;
}

export function getWebPriorityStyle(priority?: string) {
  const norm = (priority || 'Medium').trim().toUpperCase();
  if (norm === 'CRITICAL' || norm === 'HIGH') {
    return { bg: '#FEE2E2', text: '#C62828', border: '#FECACA', label: norm === 'CRITICAL' ? 'Critical' : 'High' };
  }
  if (norm === 'LOW') {
    return { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1', label: 'Low' };
  }
  return { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A', label: 'Medium' };
}

export function formatWebDate(isoString?: string): string {
  if (!isoString) return 'Date unavailable';
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return 'Date unavailable';
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Date unavailable';
  }
}

export function formatWebDateTime(isoString?: string): string {
  if (!isoString) return 'Date unavailable';
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return 'Date unavailable';
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Date unavailable';
  }
}
