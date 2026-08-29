export type ComplaintStatus = 'Submitted' | 'Under Review' | 'Assigned' | 'In Progress' | 'Resolved' | 'Rejected';
export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface TimelineEvent {
  stage: string;
  time: string;
  done: boolean;
}

export interface ComplaintUpdate {
  time: string;
  message: string;
}

export interface Complaint {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  latitude?: number | string;
  longitude?: number | string;
  city?: string;
  state?: string;
  pincode?: string;
  ward?: string;
  anonymous: boolean;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  assignedTo?: string;
  createdAt: string;
  imageUri?: string;
  userId?: string;
  timeline?: TimelineEvent[];
  updates?: ComplaintUpdate[];
  ai?: {
    category?: string;
    severity?: string;
    confidence?: number;
    recommendation?: string;
    analyzedAt?: string;
  };
}

export interface CreateComplaintInput {
  title: string;
  description: string;
  category: string;
  location: string;
  latitude?: number | string;
  longitude?: number | string;
  anonymous?: boolean;
  imageUri?: string;
  userId: string;
  priority?: ComplaintPriority;
}

export const CIVIC_CATEGORIES = [
  'Road Damage',
  'Garbage / Waste',
  'Street Light',
  'Water Supply',
  'Drainage',
  'Sewage',
  'Public Transport',
  'Traffic',
  'Electricity',
  'Public Safety',
  'Other'
] as const;
