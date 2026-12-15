import { Complaint } from '../types/complaint';

export interface StatusPresentation {
  code: string;
  label: string;
  bg: string;
  text: string;
  border: string;
}

const UNKNOWN_STATUS: StatusPresentation = {
  code: 'UNKNOWN',
  label: 'Status unavailable',
  bg: '#F1F5F9',
  text: '#5B6577',
  border: '#E3E8EF',
};

const RAW_COORDINATE_PAIR_RE =
  /^\s*\(?\s*(?:lat(?:itude)?\s*[:=]?\s*)?-?\d{1,3}(?:\.\d+)?\s*[°]?\s*[NS]?\s*[,;\s]+\s*(?:lon(?:gitude)?|lng\s*[:=]?\s*)?-?\d{1,3}(?:\.\d+)?\s*[°]?\s*[EW]?\s*\)?\s*$/i;

const PLACEHOLDER_TEXT_RE = /^(null|undefined|n\/a|na|none|unknown|-+)$/i;

export function normalizeComplaintStatus(status: unknown): string {
  if (typeof status !== 'string' && typeof status !== 'number') {
    return '';
  }
  const cleaned = String(status).trim();
  if (!cleaned) return '';
  return cleaned.toUpperCase().replace(/[\s-]+/g, '_');
}

export function getStatusPresentation(
  status: unknown,
  variant: 'default' | 'web' = 'default'
): StatusPresentation {
  const norm = normalizeComplaintStatus(status);
  if (!norm) {
    return UNKNOWN_STATUS;
  }

  switch (norm) {
    case 'SUBMITTED':
    case 'NEW':
    case 'PENDING':
      return {
        code: norm,
        label: norm === 'PENDING' ? 'Pending' : 'Submitted',
        bg: '#FEF3C7',
        text: '#B45309',
        border: '#FDE68A',
      };
    case 'UNDER_REVIEW':
      return {
        code: norm,
        label: 'Under Review',
        bg: '#F3E8FF',
        text: '#6D28D9',
        border: '#E9D5FF',
      };
    case 'ASSIGNED':
      return {
        code: norm,
        label: 'Assigned',
        bg: '#DBEAFE',
        text: '#1D4ED8',
        border: '#BFDBFE',
      };
    case 'IN_PROGRESS':
    case 'WIP':
      return {
        code: norm,
        label: 'In Progress',
        bg: '#CCFBF1',
        text: '#0F766E',
        border: '#99F6E4',
      };
    case 'RESOLVED':
    case 'CLOSED':
      return {
        code: norm,
        label: 'Resolved',
        bg: '#DCFCE7',
        text: '#15803D',
        border: '#BBF7D0',
      };
    case 'REJECTED':
    case 'CANCELLED':
      if (variant === 'web') {
        return {
          code: norm,
          label: norm === 'CANCELLED' ? 'Cancelled' : 'Rejected',
          bg: '#F1F5F9',
          text: '#475569',
          border: '#CBD5E1',
        };
      }
      return {
        code: norm,
        label: norm === 'CANCELLED' ? 'Cancelled' : 'Rejected',
        bg: '#FEE2E2',
        text: '#C62828',
        border: '#FECACA',
      };
    default: {
      const readable = norm
        .split('_')
        .filter(Boolean)
        .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
        .join(' ');
      return {
        code: norm,
        label: readable || UNKNOWN_STATUS.label,
        bg: UNKNOWN_STATUS.bg,
        text: UNKNOWN_STATUS.text,
        border: UNKNOWN_STATUS.border,
      };
    }
  }
}

export function isPendingComplaintStatus(status: unknown): boolean {
  const norm = normalizeComplaintStatus(status);
  return norm === 'SUBMITTED' || norm === 'UNDER_REVIEW' || norm === 'ASSIGNED' || norm === 'PENDING';
}

export function isInProgressComplaintStatus(status: unknown): boolean {
  const norm = normalizeComplaintStatus(status);
  return norm === 'IN_PROGRESS' || norm === 'WIP';
}

export function isResolvedComplaintStatus(status: unknown): boolean {
  const norm = normalizeComplaintStatus(status);
  return norm === 'RESOLVED' || norm === 'CLOSED';
}

export function computeCitizenComplaintStats(complaints: Complaint[]) {
  const list = Array.isArray(complaints) ? complaints : [];
  let pending = 0;
  let inProgress = 0;
  let resolved = 0;

  for (const complaint of list) {
    if (isPendingComplaintStatus(complaint?.status)) {
      pending += 1;
    } else if (isInProgressComplaintStatus(complaint?.status)) {
      inProgress += 1;
    } else if (isResolvedComplaintStatus(complaint?.status)) {
      resolved += 1;
    }
  }

  return {
    totalComplaints: list.length,
    pending,
    inProgress,
    resolved,
  };
}

export function formatReadableLocation(location: unknown, address?: unknown): string {
  const candidates = [location, address];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const trimmed = candidate.trim();
    if (!trimmed) continue;
    if (PLACEHOLDER_TEXT_RE.test(trimmed)) continue;
    if (RAW_COORDINATE_PAIR_RE.test(trimmed)) continue;
    return trimmed;
  }
  return 'Location unavailable';
}
