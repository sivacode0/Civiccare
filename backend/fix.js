const fs = require('fs');
let code = fs.readFileSync('c:/civic__careee/backend/server.js', 'utf8');

// 1. Remove the let complaints = [];
code = code.replace('let complaints = [];', '');

// 2. Fix /api/auth/send-otp
code = code.replace(
  /const existingUser = users\.find.*?;\n/g,
  'const existingUser = await User.findOne(type === \\\'email\\\' ? { email: normalized } : { phone: normalized });\n'
);
code = code.replace('app.post(\'/api/auth/send-otp\', (req, res) => {', 'app.post(\'/api/auth/send-otp\', async (req, res) => {');

// 3. Fix /api/auth/verify-otp
code = code.replace('app.post(\'/api/auth/verify-otp\', (req, res) => {', 'app.post(\'/api/auth/verify-otp\', async (req, res) => {');
code = code.replace(
  /const user = users\.find.*?;\n\s*if \(!user\) return res\.status\(404\)\.json\(\{ error: 'User not found' \}\);\n\s*const \{ password: _, \.\.\.safeUser \} = user;\n\s*return res\.json\(\{ user: safeUser, token: \`token_\$\{user\.id\}\` \}\);/g,
  `const user = await User.findOne(type === 'email' ? { email: normalized } : { phone: normalized });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { password: _, ...safeUser } = user.toObject();
    return res.json({ user: safeUser, token: \`token_\${user.id}\` });`
);

code = code.replace(
  /if \(users\.find.*?\) \{\n\s*return res\.status\(409\)\.json\(\{ error: 'Account already exists with provided email or phone' \}\);\n\s*\}/g,
  `const existing = await User.findOne({ $or: [{email: emailAddress}, {phone: phoneNumber}] });
  if (existing) return res.status(409).json({ error: 'Account already exists with provided email or phone' });`
);

code = code.replace(
  /const newUser = \{\n\s*id: 'USR' \+ String\(users\.length \+ 1\)\.padStart\(3, '0'\),\n\s*name,\n\s*email: emailAddress,\n\s*phone: phoneNumber,\n\s*password,\n\s*ward: ward \|\| 'Ward 1',\n\s*role: 'citizen',\n\s*joinedAt: new Date\(\)\.toISOString\(\),\n\s*\};\n\s*users\.push\(newUser\);\n\s*const \{ password: _, \.\.\.safeUser \} = newUser;\n\s*res\.status\(201\)\.json\(\{ user: safeUser, token: \`token_\$\{newUser\.id\}\` \}\);/g,
  `const count = await User.countDocuments();
  const newUser = new User({
    id: 'USR' + String(count + 1).padStart(3, '0'),
    name,
    email: emailAddress,
    phone: phoneNumber,
    password,
    ward: ward || 'Ward 1',
    role: 'citizen'
  });
  await newUser.save();
  const { password: _, ...safeUser } = newUser.toObject();
  res.status(201).json({ user: safeUser, token: \`token_\${newUser.id}\` });`
);


// 4. Remove the second /api/analytics and /api/history that uses 'complaints'
code = code.replace(/\/\/ ─── Analytics \(Admin\) ─────────────────────────────────────────────────────────[\s\S]*?\/\/ ─── Users ─────────────────────────────────────────────────────────────────────/g, '// ─── Users ─────────────────────────────────────────────────────────────────────');

// 5. Fix /api/complaints/:id/updates
code = code.replace(
  /app\.post\('\/api\/complaints\/:id\/updates', \(req, res\) => \{\n\s*const complaint = complaints\.find.*?;\n\s*if \(!complaint\) return res\.status\(404\)\.json\(\{ error: 'Not found' \}\);\n\s*const \{ message \} = req\.body;\n\s*if \(!message\) return res\.status\(400\)\.json\(\{ error: 'Missing message' \}\);\n\s*const update = \{\n\s*time: new Date\(\)\.toISOString\(\),\n\s*message: message\n\s*\};\n\s*complaint\.updates\.push\(update\);\n\s*res\.status\(201\)\.json\(update\);\n\s*\}\);/g,
  `app.post('/api/complaints/:id/updates', async (req, res) => {
  try {
    const complaint = await Complaint.findOne({ id: req.params.id });
    if (!complaint) return res.status(404).json({ error: 'Not found' });
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Missing message' });
    const update = { time: new Date().toLocaleString(), message };
    complaint.updates.push(update);
    await complaint.save();
    res.status(201).json(update);
  } catch(e) {
    res.status(500).json({ error: 'Server Error' });
  }
});`
);

// 6. Fix detectDuplicate
code = code.replace(
  /function detectDuplicate\(.*?\{[\s\S]*?return complaints\.find[\s\S]*?\}\n/g,
  ''
);

fs.writeFileSync('c:/civic__careee/backend/server.js', code);
console.log('Fixed server.js');
