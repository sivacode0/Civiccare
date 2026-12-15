const { execSync, spawn } = require('child_process');
const http = require('http');
const https = require('https');
const dns = require('dns').promises;
const os = require('os');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const BACKEND_DIR = path.join(ROOT_DIR, 'backend');
const ENV_PATH = path.join(ROOT_DIR, '.env');
const BACKEND_PORT = 3001;
const EXPO_PORT = 8081;
const LOCAL_BACKEND_HEALTH = `http://127.0.0.1:${BACKEND_PORT}/health`;
const TRYCLOUDFLARE_REGEX = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i;

function getLanIp() {
  const interfaces = os.networkInterfaces();

  for (const name of Object.keys(interfaces)) {
    const lower = name.toLowerCase();
    if (
      lower.includes('veth') ||
      lower.includes('virtual') ||
      lower.includes('wsl') ||
      lower.includes('hyper') ||
      lower.includes('loopback')
    ) {
      continue;
    }
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        if (
          iface.address.startsWith('192.168.') ||
          iface.address.startsWith('10.') ||
          iface.address.startsWith('172.')
        ) {
          return iface.address;
        }
      }
    }
  }

  for (const name of Object.keys(interfaces)) {
    const lower = name.toLowerCase();
    if (lower.includes('veth') || lower.includes('virtual') || lower.includes('wsl')) {
      continue;
    }
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }

  return '127.0.0.1';
}

function checkHttpOk(url, expectText = null, timeoutMs = 2500) {
  return new Promise((resolve) => {
    const client = url.startsWith('https://') ? https : http;
    const req = client.get(url, { timeout: timeoutMs }, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        if (res.statusCode === 200 && (!expectText || data.includes(expectText))) {
          resolve({ ok: true, status: res.statusCode, body: data });
        } else {
          resolve({ ok: false, status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', (err) => resolve({ ok: false, error: err.message }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, error: 'timeout' });
    });
  });
}

function getProcessOnPort(port) {
  try {
    const output = execSync('netstat -ano', { windowsHide: true }).toString();
    const lines = output.split(/\r?\n/);
    for (const line of lines) {
      if (line.includes('LISTENING')) {
        const parts = line.trim().split(/\s+/);
        if (parts[1] && parts[1].endsWith(`:${port}`)) {
          return parts[parts.length - 1];
        }
      }
    }
  } catch {
    // Ignore lookup failure
  }
  return null;
}

function getProcessCommand(pid) {
  try {
    const output = execSync(
      `powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}' | Select-Object -ExpandProperty CommandLine"`,
      { windowsHide: true }
    ).toString();
    if (output.trim()) return output.trim();
  } catch {
    // Fallback below
  }
  try {
    return execSync(`tasklist /FI "PID eq ${pid}" /NH`, { windowsHide: true }).toString().trim();
  } catch {
    return '';
  }
}

function findMatchingPids(whereClause) {
  try {
    const output = execSync(
      `powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"${whereClause}\\" | Select-Object -ExpandProperty ProcessId"`,
      { windowsHide: true }
    ).toString();
    return output
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => /^\d+$/.test(s));
  } catch {
    return [];
  }
}

function killPidTree(pid) {
  if (!pid) return;
  if (process.platform === 'win32') {
    try {
      execSync(`taskkill /F /PID ${pid} /T`, { stdio: 'ignore', windowsHide: true });
    } catch {
      // Already exited
    }
  } else {
    try {
      process.kill(-pid, 'SIGTERM');
    } catch {
      try {
        process.kill(pid, 'SIGTERM');
      } catch {
        // Already exited
      }
    }
  }
}

function resolveCloudflaredBinary() {
  try {
    const found = execSync('where cloudflared', { stdio: 'pipe', windowsHide: true }).toString().trim();
    if (found) {
      return found.split(/\r?\n/)[0].trim();
    }
  } catch {
    // Not on PATH; inspect standard Windows install locations
  }

  const candidates = [
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'cloudflared', 'cloudflared.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'cloudflared', 'cloudflared.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Links', 'cloudflared.exe'),
    path.join(process.env.USERPROFILE || '', 'scoop', 'shims', 'cloudflared.exe'),
    'C:\\ProgramData\\chocolatey\\bin\\cloudflared.exe',
  ];

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return null;
}

function resolvePythonLauncher() {
  try {
    execSync('py -m uvicorn --version', { stdio: 'pipe', windowsHide: true });
    return 'py';
  } catch (err) {
    const stderr = err?.stderr ? err.stderr.toString().trim() : err?.message;
    throw new Error(`'py -m uvicorn' is unavailable (${stderr || 'unknown error'}). Verify Python 3.14 and uvicorn are installed.`);
  }
}

function syncEnvApiUrl(apiUrl) {
  try {
    let envContent = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, 'utf8') : '';
    const envLine = `EXPO_PUBLIC_API_URL=${apiUrl}`;
    if (/^EXPO_PUBLIC_API_URL=.*$/m.test(envContent)) {
      envContent = envContent.replace(/^EXPO_PUBLIC_API_URL=.*$/m, envLine);
    } else {
      const separator = envContent.length > 0 && !envContent.endsWith('\n') ? '\n' : '';
      envContent = `${envContent}${separator}${envLine}\n`;
    }
    fs.writeFileSync(ENV_PATH, envContent, 'utf8');
  } catch (err) {
    console.warn(`[WARN] Could not update .env EXPO_PUBLIC_API_URL: ${err.message}`);
  }
}

const URN_BACKEND_FILTER = "(Name = 'py.exe' OR Name = 'python.exe') AND CommandLine LIKE '%uvicorn%main:app%'";
const TUNNEL_FILTER = "Name = 'cloudflared.exe' AND CommandLine LIKE '%127.0.0.1:3001%'";

function stopExistingCivicCareProcesses({ silent = false } = {}) {
  const backendPid = getProcessOnPort(BACKEND_PORT);
  if (backendPid) {
    const cmd = getProcessCommand(backendPid).toLowerCase();
    if (cmd.includes('uvicorn') || cmd.includes('python') || cmd.includes('py.exe')) {
      if (!silent) console.log(`Stopping existing CivicCare backend (PID ${backendPid})...`);
      killPidTree(backendPid);
    } else {
      throw new Error(
        `Port ${BACKEND_PORT} is already in use by non-CivicCare process PID ${backendPid}: "${cmd.substring(0, 120)}"`
      );
    }
  }

  const expoPid = getProcessOnPort(EXPO_PORT);
  if (expoPid) {
    const cmd = getProcessCommand(expoPid).toLowerCase();
    if (cmd.includes('node') || cmd.includes('expo')) {
      if (!silent) console.log(`Stopping existing Expo/Metro server (PID ${expoPid})...`);
      killPidTree(expoPid);
    } else {
      throw new Error(
        `Port ${EXPO_PORT} is already in use by non-Expo process PID ${expoPid}: "${cmd.substring(0, 120)}"`
      );
    }
  }

  for (const pid of findMatchingPids(URN_BACKEND_FILTER)) {
    if (!silent) console.log(`Stopping orphaned backend process (PID ${pid})...`);
    killPidTree(pid);
  }

  for (const pid of findMatchingPids(TUNNEL_FILTER)) {
    if (!silent) console.log(`Stopping existing Cloudflare tunnel (PID ${pid})...`);
    killPidTree(pid);
  }
}

async function startBackend(pythonCmd) {
  console.log('[1/3] Starting CivicCare Backend...');

  const backendLogPath = path.join(os.tmpdir(), 'civiccare-backend-dev.log');
  try {
    fs.writeFileSync(backendLogPath, '', 'utf8');
  } catch {
    // Non-fatal if temp log file cannot be initialized
  }

  const backendProc = spawn(
    pythonCmd,
    ['-m', 'uvicorn', 'main:app', '--host', '0.0.0.0', '--port', String(BACKEND_PORT)],
    {
      cwd: BACKEND_DIR,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      env: {
        ...process.env,
        CIVICCARE_ENV: 'development',
        CIVICCARE_DB_NAME: 'civiccare_test.db',
        PYTHONIOENCODING: 'utf-8',
        PYTHONUNBUFFERED: '1',
      },
    }
  );

  const logs = [];
  let exitedEarly = false;
  let exitCode = null;

  const appendLog = (chunk) => {
    const text = chunk.toString('utf8');
    try {
      fs.appendFileSync(backendLogPath, text, 'utf8');
    } catch {
      // Non-fatal
    }
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed) {
        logs.push(trimmed);
        if (logs.length > 50) logs.shift();
      }
    }
  };

  backendProc.stdout.on('data', appendLog);
  backendProc.stderr.on('data', appendLog);
  backendProc.on('exit', (code) => {
    exitedEarly = true;
    exitCode = code;
  });

  for (let attempt = 0; attempt < 60; attempt++) {
    if (exitedEarly) {
      throw new Error(
        `CivicCare backend exited prematurely (code ${exitCode}). Last output:\n${logs.join('\n')}`
      );
    }
    const health = await checkHttpOk(LOCAL_BACKEND_HEALTH, 'ok', 1500);
    if (health.ok) {
      return { proc: backendProc, logs };
    }
    await new Promise((r) => setTimeout(r, 500));
  }

  killPidTree(backendProc.pid);
  throw new Error(
    `CivicCare backend did not become healthy on port ${BACKEND_PORT} within 30s. Last output:\n${logs.join('\n')}`
  );
}

async function startCloudflareTunnel(cloudflaredExe) {
  console.log('[2/3] Creating Cloudflare HTTPS Tunnel...');

  const tunnelProc = spawn(
    cloudflaredExe,
    ['tunnel', '--url', `http://127.0.0.1:${BACKEND_PORT}`],
    {
      cwd: ROOT_DIR,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    }
  );

  const logs = [];
  let publicUrl = null;
  let tunnelConnected = false;
  let exitedEarly = false;
  let exitCode = null;

  const inspectChunk = (chunk) => {
    const text = chunk.toString();
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      logs.push(trimmed);
      if (logs.length > 30) logs.shift();

      if (!publicUrl) {
        const match = trimmed.match(TRYCLOUDFLARE_REGEX);
        if (match) {
          publicUrl = match[0];
        }
      }
      if (/Registered tunnel connection/i.test(trimmed)) {
        tunnelConnected = true;
      }
    }
  };

  tunnelProc.stdout.on('data', inspectChunk);
  tunnelProc.stderr.on('data', inspectChunk);
  tunnelProc.on('exit', (code) => {
    exitedEarly = true;
    exitCode = code;
  });

  // 1. Wait for cloudflared to emit the trycloudflare.com URL and register its edge connection
  for (let attempt = 0; attempt < 60; attempt++) {
    if (exitedEarly) {
      throw new Error(
        `Cloudflare tunnel exited prematurely (code ${exitCode}). Output:\n${logs.join('\n')}`
      );
    }
    if (publicUrl && tunnelConnected) {
      break;
    }
    await new Promise((r) => setTimeout(r, 500));
  }

  if (!publicUrl) {
    killPidTree(tunnelProc.pid);
    throw new Error(`Failed to capture trycloudflare.com URL from cloudflared. Output:\n${logs.join('\n')}`);
  }

  // 2. Wait for quick-tunnel DNS propagation using a fresh DNS resolver first so Windows does not
  //    negative-cache NXDOMAIN before the newly allocated trycloudflare.com record is published.
  const hostname = new URL(publicUrl).hostname;
  const freshResolver = new dns.Resolver();
  freshResolver.setServers(['1.1.1.1', '8.8.8.8']);
  for (let attempt = 0; attempt < 20; attempt++) {
    if (exitedEarly) {
      throw new Error(
        `Cloudflare tunnel exited while awaiting DNS propagation for ${publicUrl} (code ${exitCode}). Output:\n${logs.join('\n')}`
      );
    }
    try {
      const addrs = await freshResolver.resolve4(hostname);
      if (addrs && addrs.length > 0) break;
    } catch {
      try {
        const addrs6 = await freshResolver.resolve6(hostname);
        if (addrs6 && addrs6.length > 0) break;
      } catch {
        // Record still propagating
      }
    }
    await new Promise((r) => setTimeout(r, 1000));
  }

  // 3. Verify the public HTTPS tunnel URL actually routes to /health
  let verified = false;
  let lastHealthResult = null;
  for (let attempt = 0; attempt < 25; attempt++) {
    if (exitedEarly) {
      throw new Error(
        `Cloudflare tunnel exited while verifying ${publicUrl} (code ${exitCode}). Output:\n${logs.join('\n')}`
      );
    }
    lastHealthResult = await checkHttpOk(`${publicUrl}/health`, 'ok', 4000);
    if (lastHealthResult.ok) {
      verified = true;
      break;
    }
    if (process.platform === 'win32' && String(lastHealthResult.error || '').includes('ENOTFOUND')) {
      try {
        execSync('ipconfig /flushdns', { stdio: 'ignore', windowsHide: true });
      } catch {
        // Ignore DNS flush failures without admin rights
      }
    }
    await new Promise((r) => setTimeout(r, 1000));
  }

  if (!verified) {
    killPidTree(tunnelProc.pid);
    throw new Error(
      `Cloudflare tunnel URL ${publicUrl} failed HTTPS health check (${lastHealthResult?.error || `HTTP ${lastHealthResult?.status}`}). Output:\n${logs.join('\n')}`
    );
  }

  return { proc: tunnelProc, publicUrl, logs };
}

async function startExpoFrontend(publicUrl, lanIp) {
  console.log('[3/3] Starting Expo Frontend...');

  const expoCliPath = require.resolve('expo/bin/cli', { paths: [ROOT_DIR] });
  const expoProc = spawn(process.execPath, [expoCliPath, 'start', '--lan', '-c'], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    windowsHide: false,
    env: {
      ...process.env,
      REACT_NATIVE_PACKAGER_HOSTNAME: lanIp,
      EXPO_PUBLIC_API_URL: publicUrl,
    },
  });

  let exitedEarly = false;
  let exitCode = null;
  expoProc.on('exit', (code) => {
    exitedEarly = true;
    exitCode = code;
  });

  // Wait until Metro status endpoint reports ready (or exit early if Expo fails)
  for (let attempt = 0; attempt < 120; attempt++) {
    if (exitedEarly) {
      throw new Error(`Expo Metro exited prematurely (code ${exitCode}).`);
    }
    const metroStatus = await checkHttpOk(`http://127.0.0.1:${EXPO_PORT}/status`, 'packager-status:running', 1500);
    if (metroStatus.ok) {
      return expoProc;
    }
    await new Promise((r) => setTimeout(r, 500));
  }

  killPidTree(expoProc.pid);
  throw new Error(`Expo Metro did not become ready on port ${EXPO_PORT} within 60s.`);
}

async function start() {
  const managedProcs = {
    backend: null,
    tunnel: null,
    expo: null,
  };
  let isShuttingDown = false;

  const cleanupAll = (code = 0, reason = null) => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    if (reason) {
      console.log(`\n${reason}`);
    }
    if (managedProcs.expo?.pid) killPidTree(managedProcs.expo.pid);
    if (managedProcs.tunnel?.pid) killPidTree(managedProcs.tunnel.pid);
    if (managedProcs.backend?.pid) killPidTree(managedProcs.backend.pid);

    for (const pid of findMatchingPids(TUNNEL_FILTER)) {
      killPidTree(pid);
    }

    console.log('CivicCare development services stopped.');
    process.exit(code);
  };

  process.on('SIGINT', () => cleanupAll(0, 'Stopping all CivicCare services (Ctrl+C)...'));
  process.on('SIGTERM', () => cleanupAll(0, 'Stopping all CivicCare services (SIGTERM)...'));
  process.on('SIGBREAK', () => cleanupAll(0, 'Stopping all CivicCare services (SIGBREAK)...'));
  process.on('SIGHUP', () => cleanupAll(0, 'Stopping all CivicCare services (SIGHUP)...'));

  try {
    const pythonCmd = resolvePythonLauncher();
    const cloudflaredExe = resolveCloudflaredBinary();
    if (!cloudflaredExe) {
      throw new Error(
        'cloudflared executable not found on PATH or standard install directories. Install cloudflared before running npm run dev.'
      );
    }

    stopExistingCivicCareProcesses({ silent: false });
    await new Promise((r) => setTimeout(r, 500));

    const backend = await startBackend(pythonCmd);
    managedProcs.backend = backend.proc;
    managedProcs.backend.on('exit', (code, signal) => {
      if (!isShuttingDown) {
        const tail = backend.logs.length > 0 ? `\nLast backend output:\n${backend.logs.join('\n')}` : '';
        cleanupAll(
          1,
          `CivicCare Backend stopped unexpectedly (exit code ${code}, signal ${signal || 'none'}).${tail}`
        );
      }
    });

    const tunnel = await startCloudflareTunnel(cloudflaredExe);
    managedProcs.tunnel = tunnel.proc;
    managedProcs.tunnel.on('exit', (code) => {
      if (!isShuttingDown) {
        cleanupAll(1, `Cloudflare Tunnel stopped unexpectedly (exit code ${code}).`);
      }
    });

    syncEnvApiUrl(tunnel.publicUrl);

    const lanIp = getLanIp();
    const expoProc = await startExpoFrontend(tunnel.publicUrl, lanIp);
    managedProcs.expo = expoProc;

    console.log('\nCivicCare Backend: READY');
    console.log(`Public API URL: ${tunnel.publicUrl}`);
    console.log('Expo Metro: READY\n');

    managedProcs.expo.on('exit', (code) => {
      if (!isShuttingDown) {
        cleanupAll(code || 0, 'Expo Metro exited; stopping remaining services...');
      }
    });
  } catch (err) {
    console.error(`\n[ERROR] Startup failed: ${err.message}`);
    cleanupAll(1);
  }
}

async function stop() {
  console.log('\nStopping CivicCare development processes...');
  try {
    stopExistingCivicCareProcesses({ silent: false });
    console.log('Shutdown complete.\n');
  } catch (err) {
    console.error(`[ERROR] ${err.message}`);
    process.exit(1);
  }
}

async function statusCmd() {
  const lanIp = getLanIp();
  const backendPid = getProcessOnPort(BACKEND_PORT);
  const backendHealth = backendPid ? await checkHttpOk(LOCAL_BACKEND_HEALTH, 'ok', 1500) : { ok: false };
  const tunnelPids = findMatchingPids(TUNNEL_FILTER);
  const expoPid = getProcessOnPort(EXPO_PORT);
  const metroHealth = expoPid
    ? await checkHttpOk(`http://127.0.0.1:${EXPO_PORT}/status`, 'packager-status:running', 1500)
    : { ok: false };

  console.log('\n=================================');
  console.log('CivicCare System Status');
  console.log('=================================');
  console.log(`Backend (${BACKEND_PORT}): ${backendPid ? (backendHealth.ok ? 'READY' : 'UNHEALTHY') : 'STOPPED'}`);
  console.log(`Cloudflare Tunnel: ${tunnelPids.length > 0 ? `RUNNING (${tunnelPids.length} process)` : 'STOPPED'}`);
  console.log(`Expo/Metro (${EXPO_PORT}): ${expoPid ? (metroHealth.ok ? 'READY' : 'STARTING/BUSY') : 'STOPPED'}`);
  console.log(`LAN IP: ${lanIp}`);
  console.log('=================================\n');
}

const args = process.argv.slice(2);
const cmd = args[0] || 'start';

if (cmd === 'start') {
  start();
} else if (cmd === 'stop') {
  stop();
} else if (cmd === 'status') {
  statusCmd();
} else {
  console.log('Usage: node scripts/devManager.js [start|stop|status]');
}
