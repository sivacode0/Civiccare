export type NotificationType = 'status_update' | 'broadcast' | 'achievement' | 'assignment';

export interface Notification {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  createdAt: string;
  read: boolean;
  complaintId?: string;
}
