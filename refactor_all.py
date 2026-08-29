import os
import re

def refactor_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Only process if it uses the old static Colors
    if 'constants/colors' not in content or 'Colors' not in content:
        return

    # Skip files that were already completely refactored manually or correctly
    if 'useTheme' in content and 'getStyles = (Colors' in content:
        return

    # 1. Update imports
    content = re.sub(r"import\s+\{\s*Colors\s*\}\s+from\s+['\"]([^'\"]*)constants/colors['\"];?", 
                     r"import { useTheme } from '\1context/ThemeContext';", content)

    # Some files might import something else alongside Colors, e.g. import { Colors, Fonts }
    # I'll just use a simpler safe approach: just replace the specific Colors import line if it's alone.
    # If it's not alone, this script might miss it, but civic__careee has Colors isolated.

    # 2. Wrap StyleSheet.create
    if 'const styles = StyleSheet.create(' in content:
        content = content.replace('const styles = StyleSheet.create(', 'const getStyles = (Colors: any) => StyleSheet.create(')
    elif 'const styles = StyleSheet.create<any>(' in content:
        content = content.replace('const styles = StyleSheet.create<any>(', 'const getStyles = (Colors: any) => StyleSheet.create<any>(')
    
    # 3. Inject useTheme inside components
    # The component declaration could be export default function XYZ() or const XYZ = () => 
    component_pattern = r"(export\s+(?:default\s+)?function\s+[A-Za-z0-9_]+\s*\([^)]*\)\s*\{|const\s+[A-Za-z0-9_]+\s*=\s*(?:export\s+)?\([^)]*\)\s*=>\s*\{)"
    
    def inject_hooks(match):
        decl = match.group(1)
        injection = "\n  const { colors: Colors } = useTheme();"
        if 'getStyles' in content:
            injection += "\n  const styles = React.useMemo(() => getStyles(Colors), [Colors]);\n"
        return decl + injection
    
    # Check if useTheme was already imported (it should be now)
    if 'useTheme' in content and 'const { colors: Colors } = useTheme();' not in content:
        content = re.sub(component_pattern, inject_hooks, content, count=1)
        
    # Make sure React is imported if we use React.useMemo
    if 'React.useMemo' in content and 'import React' not in content:
        content = "import React from 'react';\n" + content

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    
    print(f"Refactored: {filepath}")

dirs = ['app', 'components']
for d in dirs:
    for root, _, files in os.walk(d):
        for f in files:
            if f.endswith('.tsx') or f.endswith('.ts'):
                refactor_file(os.path.join(root, f))

print("Done refactoring all files.")
