export type NotificationType = 
  | 'complaint_submitted' 
  | 'emergency_created' 
  | 'emergency_submitted'
  | 'critical_alert'
  | 'status_pending' 
  | 'status_in_progress' 
  | 'status_resolved' 
  | 'status_rejected' 
  | 'status_update' 
  | 'broadcast' 
  | 'achievement' 
  | 'assignment';

export interface Notification {
  id: string;
  title: string;
  // UI expects 'body' for the message content
  body: string;
  type: NotificationType;
  // UI uses camelCase timestamp
  createdAt: string;
  // UI uses 'read' boolean flag
  read: boolean;
  complaint_id?: string;
}
