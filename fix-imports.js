const fs = require('fs');
const path = require('path');

const walkSync = (dir, filelist = []) => {
  fs.readdirSync(dir).forEach(file => {
    const dirFile = path.join(dir, file);
    try {
      filelist = walkSync(dirFile, filelist);
    } catch (err) {
      if (err.code === 'ENOTDIR' || err.code === 'EBADF') filelist.push(dirFile);
    }
  });
  return filelist;
};

const appDir = path.join(__dirname, 'app');
const files = walkSync(appDir).filter(f => f.endsWith('.tsx') || f.endsWith('.ts'));

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;

  // Regex to match SafeAreaView inside react-native import
  // Example: import { View, Text, SafeAreaView, StyleSheet } from 'react-native';
  const importRegex = /import\s+{([^}]*)}\s+from\s+['"]react-native['"];?/g;
  
  content = content.replace(importRegex, (match, p1) => {
    if (p1.includes('SafeAreaView')) {
      changed = true;
      const newImports = p1.split(',').map(s => s.trim()).filter(s => s !== 'SafeAreaView' && s !== '');
      if (newImports.length > 0) {
        return `import { ${newImports.join(', ')} } from 'react-native';`;
      } else {
        return '';
      }
    }
    return match;
  });

  if (changed) {
    // Add import { SafeAreaView } from 'react-native-safe-area-context'; after the react-native import, or at the top
    const newImport = `import { SafeAreaView } from 'react-native-safe-area-context';\n`;
    
    // Check if it already exists
    if (!content.includes(`'react-native-safe-area-context'`)) {
        // Find first import and insert before it
        const firstImportIndex = content.indexOf('import ');
        if (firstImportIndex !== -1) {
            content = content.slice(0, firstImportIndex) + newImport + content.slice(firstImportIndex);
        } else {
            content = newImport + content;
        }
    } else {
       // if safe-area-context is already imported, ensure SafeAreaView is there
       const saRegex = /import\s+{([^}]*)}\s+from\s+['"]react-native-safe-area-context['"];?/g;
       let saChanged = false;
       content = content.replace(saRegex, (match, p1) => {
           if (!p1.includes('SafeAreaView')) {
               saChanged = true;
               return `import { ${p1}, SafeAreaView } from 'react-native-safe-area-context';`;
           }
           return match;
       });
       if(!saChanged && !content.includes('SafeAreaView') && content.includes(`'react-native-safe-area-context'`)) {
           // Should be handled by the replace above
       }
    }

    fs.writeFileSync(file, content, 'utf8');
    console.log('Fixed:', file);
  }
});
