import { apiClient, createTestUser, login } from '../test-utils';

jest.setTimeout(30000);

describe('Emergency Report Feature', () => {
  const userEmail = `emergency_user_${Date.now()}@example.com`;
  const userPassword = 'Password123!';
  let token: string;
  let complaintId: string;
  let complaintNumber: string;

  beforeAll(async () => {
    await createTestUser(userEmail, userPassword);
    token = await login(userEmail, userPassword);
  });

  test('Authenticated emergency report creation succeeds', async () => {
    const payload = {
      title: 'Emergency: Fire',
      description: 'A fire broke out at 5th street',
      category: 'Fire',
      location: '5th Street, City',
      latitude: 12.34,
      longitude: 56.78,
      anonymous: false,
    };
    const res = await apiClient(token).post('/emergency-reports', payload);
    expect([200, 201]).toContain(res.status);
    const data = res.data;
    expect(data.is_emergency).toBe(true);
    expect(data.priority).toBe('CRITICAL');
    expect(data.complaint_number.startsWith('EC-')).toBe(true);
    expect(data.userId).toBeTruthy();
    complaintId = data.id;
    complaintNumber = data.complaint_number;
  });

  test('Unauthenticated request is rejected', async () => {
    const payload = {
      title: 'Emergency: Medical',
      description: 'Medical emergency',
      category: 'Medical',
      location: 'Some address',
    };
    const res = await apiClient().post('/emergency-reports', payload).catch(e => e.response);
    expect(res.status).toBe(401);
  });

  test('Distinct complaint numbers for multiple reports', async () => {
    const payload = {
      title: 'Emergency: Police',
      description: 'Police needed',
      category: 'Police',
      location: 'Another address',
    };
    const res = await apiClient(token).post('/emergency-reports', payload);
    expect([200, 201]).toContain(res.status);
    expect(res.data.complaint_number).not.toBe(complaintNumber);
    expect(res.data.complaint_number.startsWith('EC-')).toBe(true);
  });

  test('Created emergency can be retrieved via normal complaint API', async () => {
    const res = await apiClient(token).get(`/complaints/${complaintId}`);
    expect(res.status).toBe(200);
    const data = res.data;
    expect(data.is_emergency).toBe(true);
    expect(data.priority).toBe('CRITICAL');
    expect(data.complaint_number).toBe(complaintNumber);
  });

  test('Another user cannot access the emergency complaint', async () => {
    const otherEmail = `other_user_${Date.now()}@example.com`;
    const otherPassword = 'Password123!';
    await createTestUser(otherEmail, otherPassword);
    const otherToken = await login(otherEmail, otherPassword);
    const res = await apiClient(otherToken).get(`/complaints/${complaintId}`).catch(e => e.response);
    // Expected 403 Forbidden or 404 Not Found depending on implementation
    expect([403, 404]).toContain(res.status);
  });
});
