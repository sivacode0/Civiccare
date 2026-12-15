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

export interface AdminRemarkItem {
  id?: string;
  remark: string;
  is_public: boolean;
  admin_name?: string;
  created_at?: string;
}

export interface AssignedOfficer {
  id: string;
  name: string;
  email?: string;
  role?: string;
}

export type SLAStatus = 'ON TIME' | 'DUE SOON' | 'OVERDUE';

export interface AnonymousTrackingRecord {
  id?: string;
  complaint_number: string;
  tracking_token: string;
  title: string;
  category: string;
  createdAt: string;
}

export interface Complaint {
  id: string;
  complaint_number?: string;
  tracking_token?: string;
  title: string;
  description: string;
  category: string;
  department?: string;
  location: string;
  address?: string;
  latitude?: number | string;
  longitude?: number | string;
  city?: string;
  state?: string;
  pincode?: string;
  ward?: string;
  anonymous?: boolean;
  status: ComplaintStatus | string;
  priority: ComplaintPriority | string;
  assignedTo?: string;
  assigned_admin_id?: number | string;
  assigned_officer?: AssignedOfficer;
  assigned_at?: string;
  due_date?: string;
  sla_status?: SLAStatus;
  createdAt: string;
  updatedAt?: string;
  imageUri?: string;
  userId?: string;
  is_emergency?: boolean;
  is_critical?: boolean;
  timeline?: TimelineEvent[];
  updates?: ComplaintUpdate[];
  remarks?: AdminRemarkItem[];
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
  ai_predicted_issue?: string;
  ai_confidence?: number;
  ai_model_version?: string;
  idempotency_key?: string;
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

export const MUNICIPAL_DEPARTMENTS = [
  'Roads & Infrastructure',
  'Sanitation & Waste',
  'Water & Drainage',
  'Electricity & Lighting',
  'Traffic & Transportation',
  'Public Safety',
  'Emergency Services',
  'General Municipal Services'
] as const;
