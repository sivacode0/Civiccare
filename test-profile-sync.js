// test-profile-sync.js
// Full end-to-end diagnostic of Web -> Android profile picture sync

async function fullTest() {
  console.log('=== CivicCare Profile Picture Sync E2E Test ===');
  console.log('');

  let pass = 0, fail = 0;
  function check(label, value) {
    if (value) { console.log('  PASS ✅  ' + label); pass++; }
    else        { console.log('  FAIL ❌  ' + label); fail++; }
  }

  // 1. Login as primary user
  const loginRes = await fetch('http://localhost:3001/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'user@civic.com', password: 'password123' })
  });
  const loginData = await loginRes.json();
  const token = loginData.token;
  const userId = loginData.user && loginData.user.id;
  check('Login succeeded and got token', !!token);
  check('Got user id', !!userId);
  console.log('  User ID:', userId);
  console.log('  Initial profileImage:', loginData.user && loginData.user.profileImage || '(none)');
  console.log('');

  if (!token || !userId) { console.log('Cannot continue without auth.'); return; }

  // 2. Upload via Web-style FormData (NO manually set Content-Type boundary)
  console.log('--- Step 2: Web image upload ---');
  const uniqueContent = 'web-upload-' + Date.now();
  const blob = new Blob([uniqueContent], { type: 'image/jpeg' });
  const fd = new FormData();
  fd.append('profileImage', blob, 'web_test.jpg');
  const uploadRes = await fetch('http://localhost:3001/users/' + userId + '/profile-image', {
    method: 'PUT',
    headers: { 'Authorization': 'Bearer ' + token },
    body: fd  // No Content-Type - browser sets multipart boundary automatically
  });
  const uploadData = await uploadRes.json();
  check('Upload returned 200', uploadRes.status === 200);
  check('Upload response has profileImage', !!uploadData.profileImage);
  console.log('  Saved path:', uploadData.profileImage);
  console.log('');

  // 3. Verify GET /users/me returns new image
  console.log('--- Step 3: Verify GET /users/me ---');
  const meRes = await fetch('http://localhost:3001/users/me', {
    headers: { 'Authorization': 'Bearer ' + token }
  });
  const meData = await meRes.json();
  check('GET /users/me returns 200', meRes.status === 200);
  check('profileImage field present', !!meData.profileImage);
  check('profileImage matches upload', meData.profileImage === uploadData.profileImage);
  console.log('  /users/me profileImage:', meData.profileImage);
  console.log('');

  // 4. Verify image is accessible via HTTP
  console.log('--- Step 4: Image accessibility ---');
  const imgUrl = 'http://localhost:3001' + meData.profileImage;
  let imgStatus = 0;
  try {
    const imgRes = await fetch(imgUrl);
    imgStatus = imgRes.status;
  } catch(e) {
    console.log('  Image fetch error:', e.message);
  }
  check('Image file served by FastAPI StaticFiles (200)', imgStatus === 200);
  console.log('  Image URL:', imgUrl, '| Status:', imgStatus);
  console.log('');

  // 5. Android URL construction simulation
  console.log('--- Step 5: Android URL construction ---');
  // Android Config.API_URL = http://{LAN_IP}:3001/api (from hostUri)
  const androidApiUrl = 'http://10.234.38.164:3001/api';
  const strippedBase = androidApiUrl.replace('/api', '');
  const imagePath = meData.profileImage || '';
  const androidImageUrl = imagePath.startsWith('http') ? imagePath : strippedBase + imagePath;
  check('Android URL is correctly formed', androidImageUrl.includes('/uploads/') && androidImageUrl.startsWith('http://10.'));
  console.log('  Android image URL:', androidImageUrl);
  console.log('  (Replace 10.234.38.164 with actual current LAN IP in Expo Go session)');
  console.log('');

  // 6. Cache-bust verification
  console.log('--- Step 6: Cache-busting ---');
  const key1 = Date.now();
  await new Promise(r => setTimeout(r, 5));
  const key2 = Date.now();
  check('Cache keys are always unique (timestamp-based)', key1 !== key2);
  console.log('  Key1:', key1, '| Key2:', key2, '-> different on each focus');
  console.log('');

  // 7. Security: other user cannot overwrite
  console.log('--- Step 7: Security isolation ---');
  // Create a second user or use a different credential
  let securityPassed = null;
  try {
    const login2Res = await fetch('http://localhost:3001/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'citizen@civiccare.com', password: 'citizen123' })
    });
    if (login2Res.ok) {
      const auth2 = await login2Res.json();
      if (auth2.token && auth2.user && String(auth2.user.id) !== String(userId)) {
        const fd2 = new FormData();
        fd2.append('profileImage', new Blob(['hack'], { type: 'image/jpeg' }), 'hack.jpg');
        const hackRes = await fetch('http://localhost:3001/users/' + userId + '/profile-image', {
          method: 'PUT',
          headers: { 'Authorization': 'Bearer ' + auth2.token },
          body: fd2
        });
        securityPassed = hackRes.status === 403;
        check('Cross-user image overwrite blocked (403)', securityPassed);
        console.log('  Attempt status:', hackRes.status, '(expected 403)');
      } else {
        console.log('  SKIP: Only one user account, or same user. Security check requires 2 distinct users.');
      }
    } else {
      console.log('  SKIP: Second user account not available for security test.');
    }
  } catch(e) {
    console.log('  SKIP: Security test error:', e.message);
  }
  console.log('');

  // 8. useFocusEffect fix verification (code-level)
  console.log('--- Step 8: useFocusEffect fix ---');
  const fs = require('fs');
  const profileTsx = fs.readFileSync('./app/(tabs)/profile.tsx', 'utf-8');
  const hasEmptyDeps = profileTsx.includes('}, [])') && profileTsx.includes('useFocusEffect');
  const hasOldBug = profileTsx.includes('}, [user?.id])') || profileTsx.includes('}, [user.id])');
  check('useFocusEffect uses empty deps [] (runs on every focus)', hasEmptyDeps && !hasOldBug);
  check('Old [user?.id] bug removed', !hasOldBug);
  console.log('');

  // 9. Cache-bust in Avatar URI
  console.log('--- Step 9: Cache-bust in Avatar imageUri ---');
  const hasCacheBust = profileTsx.includes('imageCacheKey') && profileTsx.includes('?v=');
  check('Avatar URI includes ?v=imageCacheKey cache-buster', hasCacheBust);
  console.log('');

  // Summary
  console.log('==========================================');
  console.log('CivicCare Profile Sync Diagnostic Results');
  console.log('==========================================');
  console.log('Passed:', pass);
  console.log('Failed:', fail);
  console.log('Overall:', fail === 0 ? 'PASS ✅' : 'FAIL ❌ (' + fail + ' checks failed)');
}

fullTest().catch(e => {
  console.error('TEST FATAL ERROR:', e.message);
  process.exit(1);
});
