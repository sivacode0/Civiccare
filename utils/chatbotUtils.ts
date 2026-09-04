export const QUICK_SUGGESTIONS = [
  "Track my complaint",
  "My complaints",
  "Report an issue",
  "Emergency help",
  "My notifications",
  "Give feedback"
];

export const getConversationalActions = (aiText: string): { type: string, options: string[] } | null => {
  if (!aiText) return null;
  if (aiText.includes('What type of problem would you like to report?')) {
    return { type: 'category', options: ['Road Damage', 'Garbage / Waste', 'Water Supply', 'Street Light', 'Drainage', 'Other'] };
  }
  if (aiText.includes('Where is the location of the issue?')) {
    return { type: 'location', options: ['Use my current location'] };
  }
  if (aiText.includes('Would you like me to submit it? (Yes/No)')) {
    return { type: 'confirmation', options: ['Submit Complaint', 'Cancel'] };
  }
  return null;
};

export const parseSmartCard = (text: string): { isCard: boolean, title: string, content: string } => {
  if (!text) return { isCard: false, title: '', content: text };
  const isConfirmation = text.includes('Please confirm your complaint:');
  const isTracking = text.includes('Your most recent complaint is');
  const isComplaintsList = text.includes('complaints:') && text.includes('You have');
  const isNotifications = text.includes('unread notifications:');

  if (isConfirmation || isTracking || isComplaintsList || isNotifications) {
     let title = 'Details';
     if (isConfirmation) title = 'Review Complaint';
     if (isTracking) title = 'Complaint Status';
     if (isComplaintsList) title = 'My Complaints';
     if (isNotifications) title = 'Notifications';
     
     return { isCard: true, title, content: text };
  }

  return { isCard: false, title: '', content: text };
};
