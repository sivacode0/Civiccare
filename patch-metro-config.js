const fs = require('fs');
const path = require('path');

const targetFile = path.join(__dirname, 'node_modules', 'metro-config', 'src', 'loadConfig.js');

if (fs.existsSync(targetFile)) {
  let content = fs.readFileSync(targetFile, 'utf8');
  if (!content.includes('pathToFileURL')) {
    console.log('[POSTINSTALL] Patching metro-config/src/loadConfig.js for Windows drive letter support...');
    
    const targetCode = 'const configModule = await import(absolutePath);';
    const replacementCode = `const { pathToFileURL } = require("url");
        const importPath = path.isAbsolute(absolutePath) && process.platform === "win32"
          ? pathToFileURL(absolutePath).href
          : absolutePath;
        const configModule = await import(importPath);`;
        
    if (content.includes(targetCode)) {
      content = content.replace(targetCode, replacementCode);
      fs.writeFileSync(targetFile, content, 'utf8');
      console.log('[POSTINSTALL] metro-config patched successfully.');
    } else {
      console.warn('[POSTINSTALL] Could not find the dynamic import statement in loadConfig.js. Skipping patch.');
    }
  } else {
    console.log('[POSTINSTALL] metro-config is already patched.');
  }
} else {
  console.log('[POSTINSTALL] metro-config/src/loadConfig.js not found. Skipping.');
}
