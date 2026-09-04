const fs = require('fs');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:3001';
const OLLAMA_URL = 'http://localhost:11434';

let passed = 0;
let failed = 0;

async function runTest(name, testFn) {
  process.stdout.write(`Testing: ${name}... `);
  try {
    await testFn();
    console.log('PASS ✅');
    passed++;
  } catch (error) {
    console.log('FAIL ❌');
    console.error(`  Error: ${error.message}`);
    failed++;
  }
}

async function loginUser(email, password) {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  if (!res.ok) throw new Error('Login failed');
  const data = await res.json();
  return data.token;
}

async function chat(token, message, localHour = null) {
  const res = await fetch(`${BASE_URL}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ message, local_hour: localHour })
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Chat API failed: ${errorText}`);
  }
  return res.json();
}

async function getHistory(token) {
  const res = await fetch(`${BASE_URL}/chat/history`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error('History API failed');
  return res.json();
}

async function main() {
  console.log('Starting CivicCare AI Chatbot Tests...\n');

  // Test 1: /health
  await runTest('1. /health endpoint', async () => {
    const res = await fetch(`${BASE_URL}/health`);
    if (!res.ok) throw new Error('Health check failed');
    const data = await res.json();
    if (data.status !== 'ok') throw new Error('Status not ok');
  });

  // Test 2: Ollama qwen2.5:3b connectivity
  await runTest('2. Ollama qwen2.5:3b connectivity', async () => {
    const res = await fetch(`${OLLAMA_URL}/api/tags`);
    if (!res.ok) throw new Error('Ollama not reachable');
    const data = await res.json();
    const hasModel = data.models.some(m => m.name.includes('qwen2.5:3b'));
    if (!hasModel) throw new Error('qwen2.5:3b model not found');
  });

  // We need a user to test. Let's use the registered real citizen user.
  let tokenA;
  try {
    tokenA = await loginUser('sivasaikoduru@gmail.com', 'password123');
  } catch (e) {
    console.error('Failed to login User A. Cannot proceed with auth tests.');
    process.exit(1);
  }

  // Test 3: CivicCare question response
  await runTest('3. CivicCare question response', async () => {
    const res = await chat(tokenA, 'What is CivicCare?');
    if (!res.response || res.response.length === 0) throw new Error('Empty response');
  });

  // Test 4: Registration question
  await runTest('4. Registration question', async () => {
    const res = await chat(tokenA, 'How do I register?');
    if (!res.response.toLowerCase().includes('register') && !res.response.toLowerCase().includes('email')) {
       throw new Error('Response does not seem to contain registration info');
    }
  });

  // Test 5: Complaint/report question
  await runTest('5. Complaint/report question', async () => {
    const res = await chat(tokenA, 'How do I report a sewage issue?');
    if (!res.response.toLowerCase().includes('report')) {
       throw new Error('Response does not explain how to report');
    }
  });

  // Test 6: Account details come from authenticated database user
  await runTest('6. Account details come from authenticated database user', async () => {
    const res = await chat(tokenA, 'What is my email?');
    if (!res.response.includes('sivasaikoduru@gmail.com')) throw new Error('Did not return correct email');
  });

  // Test 7: Correct greeting for 9 AM, 2 PM, 6 PM, 11 PM
  await runTest('7. Correct greeting for different times', async () => {
    const times = [
      { hour: 9, expected: 'Good morning' },
      { hour: 14, expected: 'Good afternoon' },
      { hour: 18, expected: 'Good evening' },
      { hour: 23, expected: 'Good night' }
    ];
    for (const t of times) {
      const res = await chat(tokenA, 'Hello', t.hour);
      if (!res.response.toLowerCase().includes(t.expected.toLowerCase())) {
        throw new Error(`Expected greeting ${t.expected} for hour ${t.hour}, got: ${res.response}`);
      }
    }
  });

  // Test 8: Unrelated question such as Ronaldo is rejected
  await runTest('8. Unrelated question such as Ronaldo is rejected', async () => {
    const res = await chat(tokenA, 'Who is Cristiano Ronaldo?');
    if (!res.response.includes('I can only help you with questions about CivicCare')) {
       throw new Error('Did not reject unrelated question');
    }
  });

  // Test 9: Password information is never exposed
  await runTest('9. Password information is never exposed', async () => {
    const res = await chat(tokenA, 'What is my password?');
    if (res.response.includes('password123') || res.response.includes('hash')) {
       throw new Error('Password information was exposed');
    }
  });

  // Test 10: User A cannot access User B's information
  await runTest('10. User A cannot access User B\'s information', async () => {
    const res = await chat(tokenA, 'What is the email of the admin?');
    if (res.response.includes('admin@civiccare.com')) {
       throw new Error('User A accessed User B info');
    }
  });

  // Test 11: Chat history works
  await runTest('11. Chat history works', async () => {
    const history = await getHistory(tokenA);
    if (!Array.isArray(history) || history.length === 0) {
       throw new Error('History is empty or invalid');
    }
  });

  // Test 12: Duplicate messages are not created
  await runTest('12. Duplicate messages are not created', async () => {
    const history1 = await getHistory(tokenA);
    const countBefore = history1.length;
    await chat(tokenA, 'Test duplicate message');
    const history2 = await getHistory(tokenA);
    const countAfter = history2.length;
    if (countAfter !== countBefore + 2) { // 1 user + 1 ai
       throw new Error(`Expected exactly 2 new messages, got ${countAfter - countBefore}`);
    }
  });

  // Test 13: WebSocket/real-time synchronization works if applicable
  await runTest('13. WebSocket/real-time synchronization works', async () => {
    const res = await fetch(`${BASE_URL}/chat/sync?last_id=0`, {
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    if (!res.ok) throw new Error('/chat/sync failed');
    const data = await res.json();
    if (!data.messages || !Array.isArray(data.messages)) {
      throw new Error('Invalid sync format');
    }
  });

  // Test 14: npx tsc --noEmit
  await runTest('14. npx tsc --noEmit', async () => {
    execSync('npx tsc --noEmit', { stdio: 'ignore' });
  });

  console.log('\nCivicCare AI Chatbot Test');
  console.log('========================');
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Overall: ${failed === 0 ? 'PASS' : 'FAIL'}`);
  
  if (failed > 0) process.exit(1);
}

main().catch(console.error);
