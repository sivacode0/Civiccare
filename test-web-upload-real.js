// test-web-upload-real.js
// Simulates EXACTLY what userService.ts does on Web using Axios
const axios = require('axios');

const BASE = 'http://localhost:3001';

async function run() {
  console.log('=== CivicCare Web Photo Upload Real Test (Axios path) ===\n');

  // Build same api instance as services/api.ts
  const api = axios.create({
    baseURL: BASE,
    timeout: 30000,
    headers: { 'Content-Type': 'application/json' },
  });

  // Add auth interceptor (simplified)
  let authToken = '';
  api.interceptors.request.use(async (config) => {
    if (authToken && config.headers) {
      config.headers.Authorization = `Bearer ${authToken}`;
    }
    return config;
  });

  // 1. Login
  const loginRes = await api.post('/auth/login', { email: 'user@civic.com', password: 'password123' });
  authToken = loginRes.data.token;
  const userId = loginRes.data.user.id;
  console.log('1. Login OK. user.id:', userId, '\n');

  // Helper: upload exactly as userService.ts does on Web
  async function uploadWebStyle(label, content) {
    console.log('--- Uploading', label, '---');

    // Simulate: fetch(imageUri) -> blob -> FormData
    const blob = new Blob([content], { type: 'image/jpeg' });
    const formData = new FormData();
    // Field name MUST match: 'profileImage' (as used in userService.ts)
    formData.append('profileImage', blob, `web_${label.replace(' ','_').toLowerCase()}.jpg`);

    // THE FIX: Content-Type: undefined removes Axios default 'application/json'
    // so browser sets 'multipart/form-data; boundary=...' automatically
    const headers = { 'Content-Type': undefined };

    let status = 0, responseData = null;
    try {
      const res = await api.put(`/users/${userId}/profile-image`, formData, { headers });
      status = res.status;
      responseData = res.data;
      console.log('  HTTP status:', status, status === 200 ? 'PASS ✅' : 'FAIL ❌');
      console.log('  profileImage:', responseData.profileImage);
    } catch(e) {
      status = e.response?.status || 0;
      console.log('  HTTP status:', status, 'FAIL ❌');
      console.log('  Error:', e.response?.data?.detail || e.message);
    }

    // Verify GET /users/me
    const meRes = await api.get('/users/me');
    const me = meRes.data;
    const dbMatch = me.profileImage === responseData?.profileImage;
    console.log('  DB /users/me match:', dbMatch ? 'PASS ✅' : 'FAIL ❌ (got ' + me.profileImage + ')');

    // Verify image file accessible
    let imgStatus = 0;
    try {
      const imgRes = await axios.get(BASE + me.profileImage, { responseType: 'arraybuffer' });
      imgStatus = imgRes.status;
    } catch(e) { imgStatus = e.response?.status || 0; }
    console.log('  Image file accessible:', imgStatus === 200 ? 'PASS ✅' : 'FAIL ❌ (' + imgStatus + ')');
    console.log('');

    return { path: responseData?.profileImage, ok: status === 200 && dbMatch };
  }

  // Upload A, B, C in rapid succession
  const a = await uploadWebStyle('Photo A', Buffer.from([0xFF,0xD8,0xFF,0xE0,0x00,0x10,0x4A,0x46,0x49,0x46,0x00,0x01,0x01,0x00,0x00,0x01,0x00,0x01,0x00,0x00,0xFF,0xD9]));
  const b = await uploadWebStyle('Photo B', Buffer.concat([Buffer.from([0xFF,0xD8,0xFF,0xE0]), Buffer.from('B' + Date.now())]));
  const c = await uploadWebStyle('Photo C', Buffer.concat([Buffer.from([0xFF,0xD8,0xFF,0xE0]), Buffer.from('C' + Date.now())]));

  console.log('=== SEQUENTIAL RESULTS ===');
  const allUnique = a.path && b.path && c.path && a.path !== b.path && b.path !== c.path && a.path !== c.path;
  console.log('All filenames unique:', allUnique ? 'PASS ✅' : 'FAIL ❌');
  console.log('All uploads OK:', (a.ok && b.ok && c.ok) ? 'PASS ✅' : 'FAIL ❌');

  // Final state check
  const final = await api.get('/users/me');
  console.log('Final DB = Photo C:', final.data.profileImage === c.path ? 'PASS ✅' : 'FAIL ❌');
  console.log('');
  console.log('A:', a.path);
  console.log('B:', b.path);
  console.log('C:', c.path);
  console.log('DB:', final.data.profileImage);
}

run().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
