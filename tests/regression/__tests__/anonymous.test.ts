import { apiClient, createTestUser, login, PYTHON_EXECUTABLE } from '../test-utils';

jest.setTimeout(30000);

describe('BUG-01: Anonymous Complaint Tracking Regression Suite', () => {
  const citizenAEmail = 'regtest_anon_a@example.com';
  const citizenBEmail = 'regtest_anon_b@example.com';
  const password = 'Password123!';

  let tokenA: string;
  let tokenB: string;
  let anonymousComplaintNumber: string;
  let anonymousTrackingToken: string;
  let anonymousComplaintId: string;
  let authenticatedComplaintNumber: string;

  beforeAll(async () => {
    await createTestUser(citizenAEmail, password);
    await createTestUser(citizenBEmail, password);
    tokenA = await login(citizenAEmail, password);
    tokenB = await login(citizenBEmail, password);
  });

  test('1. Anonymous complaint creation succeeds, user_id is NULL, and tracking token is returned', async () => {
    const payload = {
      title: 'Broken Storm Drain in Ward 7',
      description: 'Storm drain cover is completely broken and poses hazard',
      category: 'Drainage',
      location: '124 Market Road',
      latitude: 17.385,
      longitude: 78.486,
      anonymous: true,
      priority: 'Medium',
    };

    const res = await apiClient(tokenA).post('/complaints', payload);
    expect([200, 201]).toContain(res.status);
    const data = res.data;

    expect(data.complaint_number).toBeDefined();
    expect(data.complaint_number.startsWith('CC-')).toBe(true);
    expect(data.tracking_token).toBeDefined();
    expect(typeof data.tracking_token).toBe('string');
    expect(data.tracking_token.length).toBeGreaterThan(16);

    anonymousComplaintNumber = data.complaint_number;
    anonymousTrackingToken = data.tracking_token;
    anonymousComplaintId = data.id;

    // Verify in database directly that user_id is NULL and tracking_token_hash is stored (not plaintext token)
    const { execSync } = require('child_process');
    const dbFile = process.env.CIVICCARE_DB_NAME ? `backend/${process.env.CIVICCARE_DB_NAME}` : 'backend/civiccare_test.db';
    const pyCheckCmd = `${PYTHON_EXECUTABLE} -c "import sqlite3; c=sqlite3.connect('${dbFile}'); cur=c.cursor(); cur.execute('SELECT user_id, tracking_token_hash FROM complaints WHERE complaint_number=\\\"${anonymousComplaintNumber}\\\"'); r=cur.fetchone(); print(r[0] is None and r[1] is not None and r[1] != \\\"${anonymousTrackingToken}\\\")"`;
    const checkResult = execSync(pyCheckCmd, { cwd: require('path').join(__dirname, '../../..') }).toString().trim();
    expect(checkResult).toBe('True');
  });

  test('2. Anonymous complaint does NOT appear in GET /complaints/my for User A or User B', async () => {
    const resA = await apiClient(tokenA).get('/complaints/my');
    expect(resA.status).toBe(200);
    const complaintsA = Array.isArray(resA.data) ? resA.data : resA.data.items || [];
    const foundInA = complaintsA.some((c: any) => c.complaint_number === anonymousComplaintNumber);
    expect(foundInA).toBe(false);

    const resB = await apiClient(tokenB).get('/complaints/my');
    expect(resB.status).toBe(200);
    const complaintsB = Array.isArray(resB.data) ? resB.data : resB.data.items || [];
    const foundInB = complaintsB.some((c: any) => c.complaint_number === anonymousComplaintNumber);
    expect(foundInB).toBe(false);
  });

  test('3. Anonymous complaint cannot be viewed by regular users via standard GET /complaints/{id}', async () => {
    // Both user A and B should get 403 Forbidden because user_id is NULL and they are not ADMIN
    const errA = await apiClient(tokenA).get(`/complaints/${anonymousComplaintId}`).catch(e => e.response);
    expect(errA.status).toBe(403);

    const errB = await apiClient(tokenB).get(`/complaints/${anonymousComplaintId}`).catch(e => e.response);
    expect(errB.status).toBe(403);
  });

  test('4. POST /complaints/track succeeds with valid complaint reference and tracking token', async () => {
    const res = await apiClient().post('/complaints/track', {
      complaint_number: anonymousComplaintNumber,
      tracking_token: anonymousTrackingToken,
    });

    expect(res.status).toBe(200);
    const data = res.data;
    expect(data.complaint_number).toBe(anonymousComplaintNumber);
    expect(data.title).toBe('Broken Storm Drain in Ward 7');
    expect(data.category).toBe('Drainage');
    expect(data.status).toBe('SUBMITTED');
    expect(data.anonymous).toBe(true);
    expect(Array.isArray(data.timeline)).toBe(true);
    expect(data.timeline.length).toBeGreaterThan(0);
  });

  test('5. POST /complaints/track rejects invalid tracking token with generic 401', async () => {
    const res = await apiClient().post('/complaints/track', {
      complaint_number: anonymousComplaintNumber,
      tracking_token: 'wrong-token-value-xyz',
    }).catch(e => e.response);

    expect(res.status).toBe(401);
    expect(res.data.detail).toContain('Invalid complaint reference or tracking token');
  });

  test('6. POST /complaints/track rejects non-existent complaint number with generic 401 without revealing existence', async () => {
    const res = await apiClient().post('/complaints/track', {
      complaint_number: 'CC-9999-999999',
      tracking_token: anonymousTrackingToken,
    }).catch(e => e.response);

    expect(res.status).toBe(401);
    expect(res.data.detail).toContain('Invalid complaint reference or tracking token');
  });

  test('7. Normal authenticated complaint creation and history remains completely intact', async () => {
    const authPayload = {
      title: 'Pothole on Main Road',
      description: 'Severe pothole near crossroad',
      category: 'Road Damage',
      location: 'Main Road Ward 7',
      anonymous: false,
      priority: 'Medium',
    };

    const res = await apiClient(tokenA).post('/complaints', authPayload);
    expect([200, 201]).toContain(res.status);
    expect(res.data.tracking_token).toBeUndefined(); // Authenticated complaint must not have tracking token
    authenticatedComplaintNumber = res.data.complaint_number;

    const myRes = await apiClient(tokenA).get('/complaints/my');
    expect(myRes.status).toBe(200);
    const list = Array.isArray(myRes.data) ? myRes.data : myRes.data.items || [];
    const foundAuth = list.some((c: any) => c.complaint_number === authenticatedComplaintNumber);
    expect(foundAuth).toBe(true);
  });

  test('8. Normal authenticated complaints cannot be accessed via /complaints/track (tracking_token_hash is NULL)', async () => {
    const res = await apiClient().post('/complaints/track', {
      complaint_number: authenticatedComplaintNumber,
      tracking_token: 'any-token',
    }).catch(e => e.response);

    expect(res.status).toBe(401);
  });
});
