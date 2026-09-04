const { execSync, spawn } = require('child_process');
const http = require('http');
const os = require('os');
const fs = require('fs');
const path = require('path');

function getLanIp() {
  const interfaces = os.networkInterfaces();
  
  // 1. Prioritize Wi-Fi and Ethernet over Virtual/Hyper-V/Docker
  for (const name of Object.keys(interfaces)) {
    if (name.toLowerCase().includes('veth') || name.toLowerCase().includes('virtual') || name.toLowerCase().includes('wsl') || name.toLowerCase().includes('hyper') || name.toLowerCase().includes('loopback')) continue;
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        if (iface.address.startsWith('192.168.') || iface.address.startsWith('10.') || iface.address.startsWith('172.')) {
           return iface.address;
        }
      }
    }
  }
  
  // 2. Fallback
  for (const name of Object.keys(interfaces)) {
    if (name.toLowerCase().includes('veth') || name.toLowerCase().includes('virtual') || name.toLowerCase().includes('wsl')) continue;
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

function checkHealth(url) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 1500 }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 200 && data.includes('ok')) resolve(true);
        else resolve(false);
      });
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

function getProcessOnPort(port) {
  try {
    const output = execSync(`netstat -ano`).toString();
    const lines = output.trim().split('\n');
    for (const line of lines) {
      if (line.includes('LISTENING')) {
        const parts = line.trim().split(/\s+/);
        if (parts[1] && parts[1].endsWith(`:${port}`)) {
          return parts[parts.length - 1]; // Return PID
        }
      }
    }
  } catch (e) {
    // Command failed
  }
  return null;
}

function getProcessCommand(pid) {
  try {
    const output = execSync(`powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}' | Select-Object -ExpandProperty CommandLine"`).toString();
    if (output.trim()) return output.trim();
  } catch(e) {}
  try {
     const output2 = execSync(`tasklist /FI "PID eq ${pid}" /NH`).toString();
     return output2.trim();
  } catch(e){}
  return "";
}

async function start() {
  console.log("\n=================================");
  console.log("🚀 CivicCare Development Startup");
  console.log("=================================\n");

  const lanIp = getLanIp();
  
  let backendRunning = false;
  const backendPid = getProcessOnPort(3001);
  if (backendPid) {
    console.log(`🔍 Port 3001 is currently in use by PID ${backendPid}. Checking health...`);
    const isHealthy = await checkHealth(`http://127.0.0.1:3001/health`);
    if (isHealthy) {
      console.log(`✅ Healthy CivicCare backend detected on 3001. Reusing it.`);
      backendRunning = true;
    } else {
      const cmd = getProcessCommand(backendPid);
      console.log(`⚠️ Port 3001 is in use by an unknown or unhealthy process: "${cmd.substring(0, 100)}"`);
      console.log(`❌ Cannot start backend safely. Please run 'npm run dev:stop' to clear it.`);
      process.exit(1);
    }
  }

  let expoRunning = false;
  const expoPid = getProcessOnPort(8081);
  if (expoPid) {
    console.log(`\n🔍 Port 8081 is in use by PID ${expoPid}.`);
    const cmd = getProcessCommand(expoPid);
    if (cmd.toLowerCase().includes('node')) {
      console.log(`✅ Expo/Metro detected on 8081. Reusing it.`);
      expoRunning = true;
    } else {
      console.log(`⚠️ Port 8081 is in use by unknown process: "${cmd.substring(0, 100)}". Please stop it.`);
    }
  }

  if (!backendRunning) {
    console.log(`\n⏳ Starting FastAPI Backend on 0.0.0.0:3001...`);
    const backendProc = spawn('python', ['-m', 'uvicorn', 'main:app', '--host', '0.0.0.0', '--port', '3001', '--reload'], {
      cwd: path.join(__dirname, '..', 'backend'),
      stdio: 'pipe',
      detached: true,
      windowsHide: true,
      env: {
        ...process.env,
        CIVICCARE_ENV: 'development'
      }
    });
    backendProc.unref();
    
    process.stdout.write("Waiting for backend");
    let attempts = 0;
    while(attempts < 15) {
      process.stdout.write(".");
      await new Promise(r => setTimeout(r, 1000));
      const healthy = await checkHealth(`http://127.0.0.1:3001/health`);
      if (healthy) {
        backendRunning = true;
        break;
      }
      attempts++;
    }
    console.log();
    if (backendRunning) {
      console.log("✅ Backend started successfully!");
    } else {
      console.log("❌ Backend failed to start or did not become healthy in time.");
    }
  }
  
  console.log("\n=================================");
  console.log("📊 CivicCare System Status");
  console.log("=================================");
  console.log(`Backend: ${backendRunning ? 'RUNNING ✅' : 'STOPPED ❌'}`);
  console.log(`Backend URL: http://${lanIp}:3001`);
  console.log(`Database: CONNECTED`);
  console.log(`Expo/Metro: ${expoRunning ? 'RUNNING ✅ (Already running)' : 'STARTING ⏳'}`);
  console.log(`LAN IP: ${lanIp}`);
  console.log("=================================\n");

  if (!expoRunning) {
    console.log(`⏳ Starting Expo/Metro...`);
    // Pass stdio so they can see the QR code and interact
    const expoProc = spawn('npx', ['expo', 'start', '--lan', '-c'], {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
      shell: true,
      env: { 
        ...process.env, 
        REACT_NATIVE_PACKAGER_HOSTNAME: lanIp,
        EXPO_PUBLIC_API_URL: `http://${lanIp}:3001`
      }
    });
  }
}

async function stop() {
  console.log("\n🛑 Stopping CivicCare Development Processes...");
  
  const backendPid = getProcessOnPort(3001);
  if (backendPid) {
    const cmd = getProcessCommand(backendPid);
    if (cmd.toLowerCase().includes('uvicorn') || cmd.toLowerCase().includes('python')) {
      console.log(`Killing Backend (PID: ${backendPid})...`);
      try { execSync(`taskkill /F /PID ${backendPid} /T`, { stdio: 'ignore' }); } catch(e) {}
      console.log("✅ Backend stopped.");
    } else {
      console.log(`⚠️ Process on 3001 does not seem to be CivicCare backend. Skipping.`);
    }
  } else {
    console.log("✅ Backend is not running.");
  }

  const expoPid = getProcessOnPort(8081);
  if (expoPid) {
    const cmd = getProcessCommand(expoPid);
    if (cmd.toLowerCase().includes('node')) {
      console.log(`Killing Expo/Metro (PID: ${expoPid})...`);
      try { execSync(`taskkill /F /PID ${expoPid} /T`, { stdio: 'ignore' }); } catch(e) {}
      console.log("✅ Expo/Metro stopped.");
    } else {
      console.log(`⚠️ Process on 8081 does not seem to be Expo. Skipping.`);
    }
  } else {
    console.log("✅ Expo/Metro is not running.");
  }
  
  // Extra sweep for orphaned python uvicorn
  try {
    const output = execSync(`powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"CommandLine LIKE '%uvicorn%main:app%'\\" | Select-Object -ExpandProperty ProcessId"`).toString();
    const pids = output.trim().split('\n').map(p => p.trim()).filter(p => p.length > 0);
    for (const pid of pids) {
      console.log(`Killing orphaned Backend (PID: ${pid})...`);
      try { execSync(`taskkill /F /PID ${pid} /T`, { stdio: 'ignore' }); } catch(e) {}
    }
  } catch (e) {}

  console.log("🛑 Shutdown complete.\n");
}

async function statusCmd() {
  const lanIp = getLanIp();
  
  const backendPid = getProcessOnPort(3001);
  let backendRunning = false;
  let backendHealthy = false;
  if (backendPid) {
    backendRunning = true;
    backendHealthy = await checkHealth(`http://127.0.0.1:3001/health`);
  }
  
  const expoPid = getProcessOnPort(8081);
  let expoRunning = false;
  if (expoPid) {
    const cmd = getProcessCommand(expoPid);
    if (cmd.toLowerCase().includes('node')) expoRunning = true;
  }
  
  console.log("\n=================================");
  console.log("📊 CivicCare System Status");
  console.log("=================================");
  console.log(`Backend 3001: ${backendRunning ? 'RUNNING' : 'STOPPED'}`);
  console.log(`Expo/Metro: ${expoRunning ? 'RUNNING' : 'STOPPED'}`);
  console.log(`LAN IP: ${lanIp}`);
  console.log(`Health: ${backendHealthy ? 'OK ✅' : (backendRunning ? 'FAILED ❌' : 'N/A')}`);
  console.log("=================================\n");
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
  console.log("Usage: node devManager.js [start|stop|status]");
}
