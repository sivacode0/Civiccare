import {
  computeCitizenComplaintStats,
  formatReadableLocation,
  getStatusPresentation,
  isPendingComplaintStatus,
} from '../../../utils/complaintPresentation';
import { Complaint } from '../../../types/complaint';

describe('CivicCare Phase 1 Home Status, Stats & Location Helpers', () => {
  test('maps all six complaint statuses to requested labels and colors', () => {
    expect(getStatusPresentation('SUBMITTED')).toMatchObject({ label: 'Submitted', text: '#B45309' });
    expect(getStatusPresentation('under_review')).toMatchObject({ label: 'Under Review', text: '#6D28D9' });
    expect(getStatusPresentation('ASSIGNED')).toMatchObject({ label: 'Assigned', text: '#1D4ED8' });
    expect(getStatusPresentation('in-progress')).toMatchObject({ label: 'In Progress', text: '#0F766E' });
    expect(getStatusPresentation('RESOLVED')).toMatchObject({ label: 'Resolved', text: '#15803D' });
    expect(getStatusPresentation('REJECTED')).toMatchObject({ label: 'Rejected', text: '#C62828' });
  });

  test('never returns blank status when missing or empty', () => {
    expect(getStatusPresentation(null).label).toBe('Status unavailable');
    expect(getStatusPresentation(undefined).label).toBe('Status unavailable');
    expect(getStatusPresentation('').label).toBe('Status unavailable');
    expect(getStatusPresentation('   ').label).toBe('Status unavailable');
  });

  test('pending count matches Profile rule across more than 50 complaints and excludes resolved/rejected', () => {
    expect(isPendingComplaintStatus('SUBMITTED')).toBe(true);
    expect(isPendingComplaintStatus('UNDER_REVIEW')).toBe(true);
    expect(isPendingComplaintStatus('ASSIGNED')).toBe(true);
    expect(isPendingComplaintStatus('IN_PROGRESS')).toBe(false);
    expect(isPendingComplaintStatus('RESOLVED')).toBe(false);
    expect(isPendingComplaintStatus('REJECTED')).toBe(false);

    const sample: Complaint[] = [
      ...Array.from({ length: 55 }, (_, i) => ({
        id: String(i + 1),
        userId: '1',
        title: `Submitted ${i}`,
        description: 'desc',
        category: 'Road Damage',
        priority: 'Medium' as const,
        status: 'SUBMITTED' as const,
        location: 'MG Road',
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      })),
      {
        id: '56',
        userId: '1',
        title: 'Under review case',
        description: 'desc',
        category: 'Drainage',
        priority: 'High' as const,
        status: 'UNDER_REVIEW' as const,
        location: 'Banjara Hills',
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      },
      {
        id: '57',
        userId: '1',
        title: 'Assigned case',
        description: 'desc',
        category: 'Street Light',
        priority: 'Medium' as const,
        status: 'ASSIGNED' as const,
        location: 'Jubilee Hills',
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      },
      {
        id: '58',
        userId: '1',
        title: 'In progress case',
        description: 'desc',
        category: 'Water Supply',
        priority: 'Medium' as const,
        status: 'IN_PROGRESS' as const,
        location: 'Madhapur',
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      },
      {
        id: '59',
        userId: '1',
        title: 'Resolved case',
        description: 'desc',
        category: 'Garbage / Waste',
        priority: 'Low' as const,
        status: 'RESOLVED' as const,
        location: 'Ameerpet',
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      },
      {
        id: '60',
        userId: '1',
        title: 'Rejected case',
        description: 'desc',
        category: 'Other',
        priority: 'Low' as const,
        status: 'REJECTED' as const,
        location: 'Begumpet',
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      },
    ];

    expect(computeCitizenComplaintStats(sample)).toEqual({
      totalComplaints: 60,
      pending: 57,
      inProgress: 1,
      resolved: 1,
    });
  });

  test('displays readable addresses and hides raw coordinates or missing values', () => {
    expect(formatReadableLocation('Ward 12, Jubilee Hills')).toBe('Ward 12, Jubilee Hills');
    expect(formatReadableLocation('', 'Park Avenue, Sector 4')).toBe('Park Avenue, Sector 4');
    expect(formatReadableLocation('17.3850, 78.4867')).toBe('Location unavailable');
    expect(formatReadableLocation('Lat: 17.385, Lng: 78.486')).toBe('Location unavailable');
    expect(formatReadableLocation(null, undefined)).toBe('Location unavailable');
    expect(formatReadableLocation('N/A')).toBe('Location unavailable');
  });

  test('renders rejected status in grey on web while preserving red default on mobile', () => {
    expect(getStatusPresentation('REJECTED', 'web')).toMatchObject({
      label: 'Rejected',
      bg: '#F1F5F9',
      text: '#475569',
      border: '#CBD5E1',
    });
    expect(getStatusPresentation('REJECTED', 'default')).toMatchObject({
      label: 'Rejected',
      text: '#C62828',
    });
  });
});
