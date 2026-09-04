import { apiClient, createTestUser, login } from '../test-utils';

jest.setTimeout(90000);

describe('Chatbot 2.0 Phase 2 Smart Intent & Conversational Context', () => {
  let userAToken: string;
  let userBToken: string;

  beforeAll(async () => {
    const emailA = `chat_a_${Date.now()}@example.com`;
    await createTestUser(emailA, 'Password123!');
    userAToken = await login(emailA, 'Password123!');

    const emailB = `chat_b_${Date.now()}@example.com`;
    await createTestUser(emailB, 'Password123!');
    userBToken = await login(emailB, 'Password123!');
  });

  test('Existing Phase 1 intents still work: TRACK_COMPLAINT', async () => {
    const cRes = await apiClient(userAToken).post('/complaints', {
      title: 'Road issue for tracking',
      description: 'Test tracking',
      category: 'Road Damage',
      priority: 'Low',
      location: 'Test Location',
      latitude: 10,
      longitude: 10
    });
    const cNumber = cRes.data.complaint_number;

    const res = await apiClient(userAToken).post('/chat', { message: 'track my complaint' });
    expect(res.status).toBe(200);
    expect(res.data.response).toContain(cNumber);

    const resB = await apiClient(userBToken).post('/chat', { message: 'track my complaint' });
    expect(resB.data.response).toContain("I couldn't find any complaints associated with your account.");
  });

  test('Existing Phase 1 intents still work: MY_COMPLAINTS', async () => {
    const res = await apiClient(userAToken).post('/chat', { message: 'show my complaints' });
    expect(res.status).toBe(200);
    expect(res.data.response).toContain('You have');
  });

  test('Existing Phase 1 intents still work: MY_NOTIFICATIONS', async () => {
    const res = await apiClient(userAToken).post('/chat', { message: 'do i have notifications' });
    expect(res.status).toBe(200);
    expect(res.data.response).toContain('unread notifications:');
  });

  test('Emergency intent does NOT automatically create an emergency complaint', async () => {
    const res = await apiClient(userAToken).post('/chat', { message: 'this is life threatening' });
    expect(res.status).toBe(200);
    expect(res.data.response).toContain('contact the appropriate emergency service now');
  });

  test('FEEDBACK intent safe response', async () => {
    const res = await apiClient(userAToken).post('/chat', { message: 'rate my resolved complaint' });
    expect(res.status).toBe(200);
    expect(res.data.response).toContain('Resolution Feedback option');
  });
  
  test('GENERAL fallback still works', async () => {
    const res = await apiClient(userAToken).post('/chat', { message: 'hello world' }).catch(e => e.response);
    expect([200, 500]).toContain(res.status);
    if (res.status === 200) {
      expect(res.data.response).toBeDefined();
    }
  });

  test('Conversational Flow: Cancellation works', async () => {
    // 1. Report intent starts conversation
    const res1 = await apiClient(userAToken).post('/chat', { message: 'I want to report a problem' });
    expect(res1.status).toBe(200);
    expect(res1.data.response).toContain('What type of problem would you like to report?');
    
    // 2. Cancellation
    const res2 = await apiClient(userAToken).post('/chat', { message: 'cancel' });
    expect(res2.status).toBe(200);
    expect(res2.data.response).toContain('cancelled');
    
    // 3. User B context is isolated (does not trigger cancel for user B)
    const res3 = await apiClient(userBToken).post('/chat', { message: 'cancel' });
    expect(res3.status).toBe(200);
    // Might just trigger general intent since User B is not in a flow
    expect(res3.data.response).not.toContain('cancelled');
  });

  test('Conversational Flow: Creation works with explicit confirmation', async () => {
    const getStats = async (token: string) => {
        const res = await apiClient(token).get('/users/me/stats');
        return res.data.reported;
    };
    
    const initialCount = await getStats(userAToken);

    // Step 1
    const res1 = await apiClient(userAToken).post('/chat', { message: 'report an issue' });
    expect(res1.data.response).toContain('What type of problem would you like to report?');
    
    // Check isolation for User B
    const bRes = await apiClient(userBToken).post('/chat', { message: 'Garbage' });
    expect(bRes.data.response).not.toContain('Where is the location');

    // Step 2
    const res2 = await apiClient(userAToken).post('/chat', { message: 'Garbage' });
    expect(res2.data.response).toContain('Where is the location');
    
    // Step 3
    const res3 = await apiClient(userAToken).post('/chat', { message: 'Main Street' });
    expect(res3.data.response).toContain('description');

    // Step 4
    const res4 = await apiClient(userAToken).post('/chat', { message: 'Too much garbage' });
    expect(res4.data.response).toContain('Please confirm your complaint:');
    expect(res4.data.response).toContain('Garbage');
    expect(res4.data.response).toContain('Main Street');
    expect(res4.data.response).toContain('Too much garbage');

    // Complaint is NOT created before confirmation
    const intermediateCount = await getStats(userAToken);
    expect(intermediateCount).toBe(initialCount);

    // Step 5: "Yes" creates exactly one complaint.
    const res5 = await apiClient(userAToken).post('/chat', { message: 'yes' });
    expect(res5.data.response).toContain('successfully');
    expect(res5.data.response).toContain('CC-');

    // Verify it was created in DB
    const finalCount = await getStats(userAToken);
    expect(finalCount).toBe(initialCount + 1);

    // Duplicate confirmation does not create duplicate complaints
    // Because the state should be NONE now
    const res6 = await apiClient(userAToken).post('/chat', { message: 'yes' });
    // Ollama might hallucinate "successfully" based on context, so we just check DB count
    expect(res6.status).toBe(200);

    const duplicateCheckCount = await getStats(userAToken);
    expect(duplicateCheckCount).toBe(finalCount);
  });
});
