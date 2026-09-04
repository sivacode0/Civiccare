import { apiClient, createTestUser, login, createComplaint } from '../test-utils';

jest.setTimeout(30000);

describe('Citizens Directory Integration & Security', () => {
  let citizenAToken: string;
  let citizenBToken: string;
  let adminToken: string;

  let citizenAId: string;
  let citizenBId: string;
  let citizenAEmail: string;
  let citizenBEmail: string;

  beforeAll(async () => {
    // Create Citizen A
    citizenAEmail = `cit_a_${Date.now()}@example.com`;
    await createTestUser(citizenAEmail, 'Password123!', 'citizen');
    citizenAToken = await login(citizenAEmail, 'Password123!');

    // Get Citizen A user ID from /users/me
    const meA = await apiClient(citizenAToken).get('/users/me');
    citizenAId = String(meA.data.id);

    // Create Citizen B
    citizenBEmail = `cit_b_${Date.now()}@example.com`;
    await createTestUser(citizenBEmail, 'Password123!', 'citizen');
    citizenBToken = await login(citizenBEmail, 'Password123!');

    const meB = await apiClient(citizenBToken).get('/users/me');
    citizenBId = String(meB.data.id);

    // Create Admin User
    const adminEmail = `admin_cit_${Date.now()}@example.com`;
    await createTestUser(adminEmail, 'Password123!', 'admin');
    adminToken = await login(adminEmail, 'Password123!');

    // Create a regular complaint for Citizen A
    await createComplaint(citizenAToken, {
      title: 'Pothole on Main St',
      description: 'Dangerous pothole needs fixing',
      category: 'Road Damage',
      priority: 'High',
      address: '100 Main St',
      latitude: 12.9716,
      longitude: 77.5946
    });

    // Create an emergency complaint for Citizen A
    await apiClient(citizenAToken).post('/emergency-reports', {
      title: 'Gas Leak Emergency',
      description: 'Smell gas in residential area',
      category: 'Public Safety',
      location: '200 Main St'
    });
  });

  test('1. Admin can list citizens', async () => {
    const res = await apiClient(adminToken).get('/admin/citizens');
    expect(res.status).toBe(200);
    expect(res.data).toHaveProperty('citizens');
    expect(res.data).toHaveProperty('total');
    expect(Array.isArray(res.data.citizens)).toBe(true);
    expect(res.data.citizens.length).toBeGreaterThan(0);
  });

  test('2. Citizen receives 403 when requesting admin citizens endpoint', async () => {
    const res = await apiClient(citizenAToken).get('/admin/citizens').catch(e => e.response);
    expect(res.status).toBe(403);
  });

  test('3. Unauthenticated request is rejected (401/403)', async () => {
    const res = await apiClient().get('/admin/citizens').catch(e => e.response);
    expect([401, 403]).toContain(res.status);
  });

  test('4. Admin can view citizen details with aggregate stats', async () => {
    const res = await apiClient(adminToken).get(`/admin/citizens/${citizenAId}`);
    expect(res.status).toBe(200);
    expect(res.data.id).toBe(citizenAId);
    expect(res.data.email).toBe(citizenAEmail);
    expect(res.data).toHaveProperty('stats');
    expect(res.data.stats.total_reports).toBeGreaterThanOrEqual(2);
    expect(res.data.stats.emergency_reports).toBeGreaterThanOrEqual(1);
  });

  test('5. Admin can view citizen complaints history', async () => {
    const res = await apiClient(adminToken).get(`/admin/citizens/${citizenAId}/complaints`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.data)).toBe(true);
    expect(res.data.length).toBeGreaterThanOrEqual(2);
  });

  test('6. Citizen cannot view another citizen or any citizen details through admin APIs', async () => {
    const resDetail = await apiClient(citizenBToken).get(`/admin/citizens/${citizenAId}`).catch(e => e.response);
    expect(resDetail.status).toBe(403);

    const resComplaints = await apiClient(citizenBToken).get(`/admin/citizens/${citizenAId}/complaints`).catch(e => e.response);
    expect(resComplaints.status).toBe(403);
  });

  test('7. Pagination works correctly on GET /admin/citizens', async () => {
    const resPage1 = await apiClient(adminToken).get('/admin/citizens?page=1&limit=1');
    expect(resPage1.status).toBe(200);
    expect(resPage1.data.page).toBe(1);
    expect(resPage1.data.limit).toBe(1);
    expect(resPage1.data.citizens.length).toBe(1);
    expect(resPage1.data.total_pages).toBeGreaterThanOrEqual(1);
  });

  test('8. Search works correctly on GET /admin/citizens', async () => {
    const resSearch = await apiClient(adminToken).get(`/admin/citizens?search=${encodeURIComponent(citizenAEmail)}`);
    expect(resSearch.status).toBe(200);
    expect(resSearch.data.citizens.length).toBe(1);
    expect(resSearch.data.citizens[0].email).toBe(citizenAEmail);
  });

  test('9. Invalid citizen ID returns 404', async () => {
    const resDetail = await apiClient(adminToken).get('/admin/citizens/999999999').catch(e => e.response);
    expect(resDetail.status).toBe(404);

    const resComplaints = await apiClient(adminToken).get('/admin/citizens/999999999/complaints').catch(e => e.response);
    expect(resComplaints.status).toBe(404);
  });

  test('10. Search with non-existent query returns empty citizens array', async () => {
    const res = await apiClient(adminToken).get('/admin/citizens?search=nonexistent_user_xyz_999');
    expect(res.status).toBe(200);
    expect(res.data.citizens).toEqual([]);
    expect(res.data.total).toBe(0);
  });

  test('11. Sensitive fields (password, password_hash, OTP, JWT, token) are NEVER exposed', async () => {
    const listRes = await apiClient(adminToken).get('/admin/citizens');
    const citizenItem = listRes.data.citizens[0];
    expect(citizenItem).not.toHaveProperty('password');
    expect(citizenItem).not.toHaveProperty('password_hash');
    expect(citizenItem).not.toHaveProperty('otp');
    expect(citizenItem).not.toHaveProperty('jwt');
    expect(citizenItem).not.toHaveProperty('token');
    expect(citizenItem).not.toHaveProperty('refresh_token');

    const detailRes = await apiClient(adminToken).get(`/admin/citizens/${citizenAId}`);
    expect(detailRes.data).not.toHaveProperty('password');
    expect(detailRes.data).not.toHaveProperty('password_hash');
    expect(detailRes.data).not.toHaveProperty('otp');
    expect(detailRes.data).not.toHaveProperty('jwt');
    expect(detailRes.data).not.toHaveProperty('token');
  });

  test('12. Emergency and critical report statistics reflect accurate counts', async () => {
    const detailRes = await apiClient(adminToken).get(`/admin/citizens/${citizenAId}`);
    const stats = detailRes.data.stats;
    expect(stats).toHaveProperty('emergency_reports');
    expect(stats.emergency_reports).toBeGreaterThanOrEqual(1);
    expect(stats).toHaveProperty('critical_reports');
  });

  test('13. Complaint history is strictly filtered by citizen_id (no cross-user leak)', async () => {
    const complaintsA = await apiClient(adminToken).get(`/admin/citizens/${citizenAId}/complaints`);
    const complaintsB = await apiClient(adminToken).get(`/admin/citizens/${citizenBId}/complaints`);

    // Ensure all complaints in list A belong to Citizen A (or check that Citizen B's complaints don't contain A's)
    expect(Array.isArray(complaintsA.data)).toBe(true);
    expect(Array.isArray(complaintsB.data)).toBe(true);

    const aCompIds = new Set(complaintsA.data.map((c: any) => c.id));
    for (const bComp of complaintsB.data) {
      expect(aCompIds.has(bComp.id)).toBe(false);
    }
  });
});
