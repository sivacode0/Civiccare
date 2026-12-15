import { apiClient, createTestUser, login } from '../test-utils';

jest.setTimeout(30000);

describe('Notifications Integration', () => {
  let userAToken: string;
  let userBToken: string;
  let adminToken: string;
  let userAComplaintId: string;
  let newComplaintId: string;

  beforeAll(async () => {
    const emailA = 'regtest_notif_a@example.com';
    await createTestUser(emailA, 'Password123!');
    userAToken = await login(emailA, 'Password123!');

    const emailB = 'regtest_notif_b@example.com';
    await createTestUser(emailB, 'Password123!');
    userBToken = await login(emailB, 'Password123!');

    const emailAdmin = 'regtest_notif_admin@example.com';
    await createTestUser(emailAdmin, 'Password123!', 'admin');
    adminToken = await login(emailAdmin, 'Password123!');
  });

  test('unauthenticated user gets 401', async () => {
    const res = await apiClient().get('/notifications').catch(e => e.response);
    expect(res.status).toBe(401);
  });

  test('complaint creation creates notification', async () => {
    const payload = {
      title: 'Test Complaint for Notifications',
      description: 'Need to test notification trigger',
      category: 'Road Damage',
      priority: 'High',
      location: '123 Test Ave',
      latitude: 10,
      longitude: 20
    };
    const cRes = await apiClient(userAToken).post('/complaints', payload);
    // expect 200 or 201
    expect([200, 201]).toContain(cRes.status);
    userAComplaintId = cRes.data.id;

    // Verify Notification
    const nRes = await apiClient(userAToken).get('/notifications');
    expect(nRes.status).toBe(200);
    const notifications = nRes.data;
    expect(notifications.length).toBeGreaterThan(0);
    const lastNotif = notifications[0];
    expect(lastNotif.type).toBe('complaint_submitted');
    expect(lastNotif.complaint_id).toBe(String(userAComplaintId));
    expect(lastNotif.title).toBe('Complaint Submitted');
  });

  test('emergency creation creates notification', async () => {
    const payload = {
      title: 'Emergency for Notifications',
      description: 'Emergency test',
      category: 'Public Safety',
      location: 'Emergency Location'
    };
    const eRes = await apiClient(userAToken).post('/emergency-reports', payload);
    expect([200, 201]).toContain(eRes.status);
    const emergencyId = eRes.data.id;

    const nRes = await apiClient(userAToken).get('/notifications');
    expect(nRes.status).toBe(200);
    const notifications = nRes.data;
    const lastNotif = notifications[0];
    expect(lastNotif.type).toBe('emergency_created');
    expect(lastNotif.complaint_id).toBe(String(emergencyId));
    expect(lastNotif.title).toBe('Emergency Report Created');
  });

  test('User A cannot see User B notifications', async () => {
    const nRes = await apiClient(userBToken).get('/notifications');
    expect(nRes.status).toBe(200);
    expect(nRes.data.length).toBe(0);
  });

  test('unread count is correct', async () => {
    const res = await apiClient(userAToken).get('/notifications/unread-count');
    expect(res.status).toBe(200);
    expect(res.data.count).toBeGreaterThanOrEqual(2);
  });

  test('single notification can be marked read', async () => {
    let res = await apiClient(userAToken).get('/notifications');
    const notifId = res.data[0].id;
    
    const pRes = await apiClient(userAToken).patch(`/notifications/${notifId}/read`);
    expect(pRes.status).toBe(200);

    res = await apiClient(userAToken).get('/notifications');
    const notif = res.data.find((n: any) => n.id === notifId);
    expect(notif.is_read).toBe(true);
  });

  test('User A cannot mark User B notification as read', async () => {
    let res = await apiClient(userAToken).get('/notifications');
    const notifId = res.data[0].id;

    const pRes = await apiClient(userBToken).patch(`/notifications/${notifId}/read`).catch(e => e.response);
    expect(pRes.status).toBe(404);
  });

  test('mark-all-read works', async () => {
    const mRes = await apiClient(userAToken).post('/notifications/read-all');
    expect(mRes.status).toBe(200);

    const res = await apiClient(userAToken).get('/notifications/unread-count');
    expect(res.status).toBe(200);
    expect(res.data.count).toBe(0);
  });
});
