/**
 * Utility to identify automated test runner accounts and synthetic test records.
 * Uses explicit synthetic test metadata flags (`is_test` / `is_synthetic`) and
 * explicit test runner account identities — NEVER complaint titles, categories,
 * or numeric complaint ID thresholds.
 */

export const GENUINE_USER_IDS = new Set<number>([1, 2, 4]);

export const isTestAccount = (
  user: {
    email?: string;
    id?: string | number;
    user_id?: string | number;
    name?: string;
    full_name?: string;
    is_test?: boolean;
    is_test_account?: boolean;
    is_synthetic?: boolean;
  } | null | undefined
): boolean => {
  if (!user) return false;
  if (user.is_test === true || user.is_test_account === true || user.is_synthetic === true) {
    return true;
  }

  const rawId = user.id ?? user.user_id;
  const id = Number(rawId);
  if (!isNaN(id) && GENUINE_USER_IDS.has(id)) return false;

  const email = (user.email || '').toLowerCase().trim();
  const name = (user.name || user.full_name || '').trim().toLowerCase();

  // Deterministic regression test accounts created for Jest tests (IDs 60-71)
  if (!isNaN(id) && id >= 60 && id <= 71) return true;

  // Patterns strictly used by automated test suites
  if (
    email.startsWith('regtest_') ||
    email.startsWith('api_user_') ||
    email.startsWith('api_other_') ||
    email.startsWith('otp_expiry_test@') ||
    email.startsWith('med01_') ||
    email.startsWith('med02_') ||
    email.startsWith('med04_') ||
    email.startsWith('med05_') ||
    email.startsWith('med_e2e_') ||
    email.startsWith('chat_') ||
    email.startsWith('cit_') ||
    email.startsWith('notif_') ||
    email.startsWith('emergency_user') ||
    email.startsWith('anon_user_') ||
    email.startsWith('other_user_') ||
    email.startsWith('test_') ||
    email.includes('_test@') ||
    email.endsWith('@example.com')
  ) {
    return true;
  }
  if (name === 'test user') return true;

  return false;
};

export const isTestComplaint = (complaint: any): boolean => {
  if (!complaint) return false;

  // 1. Explicit synthetic metadata from backend/test runner
  if (
    complaint.is_test === true ||
    complaint.is_synthetic === true ||
    complaint.metadata?.is_test === true ||
    complaint.metadata?.is_synthetic === true
  ) {
    return true;
  }

  // 2. Owner account identity (never inspect complaint title, category, or ID threshold)
  if (complaint.citizen && isTestAccount(complaint.citizen)) return true;

  const userId = Number(complaint.user_id ?? complaint.userId);
  if (!isNaN(userId) && !GENUINE_USER_IDS.has(userId) && userId >= 60 && userId <= 71) {
    return true;
  }

  const ownerEmail = (complaint.user_email || complaint.citizen_email || '').toLowerCase().trim();
  if (ownerEmail && isTestAccount({ email: ownerEmail })) {
    return true;
  }

  return false;
};

export const isTestNotification = (notification: any): boolean => {
  if (!notification) return false;

  // 1. Explicit synthetic metadata from backend/test runner
  if (
    notification.is_test === true ||
    notification.is_synthetic === true ||
    notification.metadata?.is_test === true ||
    notification.metadata?.is_synthetic === true
  ) {
    return true;
  }

  // 2. Associated citizen identity if present
  if (notification.citizen && isTestAccount(notification.citizen)) {
    return true;
  }

  // 3. Explicit test runner markers in notification message text (never ID threshold or title)
  const body = (notification.message || notification.body || '').toLowerCase();
  if (
    body.includes('regtest_') ||
    body.includes('@example.com') ||
    body.includes('api_user_') ||
    body.includes('api_other_')
  ) {
    return true;
  }

  return false;
};
