const BASE_URL = process.argv[2] || "http://127.0.0.1:3001";
const LAN_URL = process.argv[3] || BASE_URL;

console.log("=========================================");
console.log("CIVICCARE COMPLETE END-TO-END INTEGRATION TEST");
console.log("Testing Base URL: " + BASE_URL);
console.log("Testing LAN URL: " + LAN_URL);
console.log("=========================================\n");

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

async function loginUser(url, email, password) {
  const res = await fetch(`${url}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  if (!res.ok) {
     const err = await res.text();
     throw new Error(`Login failed: ${err}`);
  }
  const data = await res.json();
  return data.token;
}

async function main() {
  await runTest('1. Health Check Localhost', async () => {
    const res = await fetch(`${BASE_URL}/health`);
    if (!res.ok) throw new Error('Health check failed');
  });

  await runTest('2. Health Check LAN IP', async () => {
    const res = await fetch(`${LAN_URL}/health`);
    if (!res.ok) throw new Error('LAN Health check failed');
  });

  // Seed user logic was done via sqlite in python, but we can just use demo user
  const email = "user@civic.com";
  const pwd = "password123";
  let token = "";

  await runTest('3. Login Web-style (Localhost)', async () => {
    token = await loginUser(BASE_URL, email, pwd);
    if (!token) throw new Error("No token returned");
  });

  let newComplaintId = "";

  await runTest('4. Web -> DB (Create Complaint)', async () => {
    const complaintData = {
        title: "Test Sync Pothole " + Date.now(),
        description: "Big pothole",
        category: "Roads",
        address: "123 Test St",
        latitude: 13.0,
        longitude: 80.0
    };
    const res = await fetch(`${BASE_URL}/complaints`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
      body: JSON.stringify(complaintData)
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    newComplaintId = data.id || data.complaint_number;
    if (!newComplaintId) throw new Error("Did not return complaint ID");
  });

  await runTest('5. Android -> DB (Read Web Complaint)', async () => {
    // Simulating Android by reading via LAN URL
    const res = await fetch(`${LAN_URL}/complaints`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    const found = data.find(c => c.id === newComplaintId || c.complaint_number === newComplaintId);
    if (!found) throw new Error("Android failed to see complaint created by Web");
  });
  
  await runTest('6. Profile Info Isolation (Security)', async () => {
    const res = await fetch(`${BASE_URL}/users/me`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    if (data.email !== email) throw new Error("Profile returned wrong email");
  });

  await runTest('7. Android -> DB (Update Profile)', async () => {
    const meRes = await fetch(`${BASE_URL}/users/me`, { headers: { "Authorization": `Bearer ${token}` } });
    const meData = await meRes.json();
    const myId = meData.id;

    const newName = "Demo Citizen " + Date.now();
    const res = await fetch(`${LAN_URL}/users/${myId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
      body: JSON.stringify({ name: newName })
    });
    if (!res.ok) throw new Error(await res.text());
  });

  await runTest('8. Web -> DB (Read Android Profile Update)', async () => {
    const res = await fetch(`${BASE_URL}/users/me`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    if (!data.name || !data.name.startsWith("Demo Citizen ")) throw new Error(`Web didn't see Android's profile update. Got: ${JSON.stringify(data)}`);
  });

  console.log("\n=========================================");
  console.log(`Integration Test Summary: ${passed} PASS, ${failed} FAIL`);
  console.log("=========================================\n");
  if (failed > 0) process.exit(1);
}

main().catch(console.error);
