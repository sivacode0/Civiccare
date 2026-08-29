import os
import re

def refactor_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    if 'Colors' not in content or 'constants/colors' not in content:
        return

    # 1. Update imports
    # Replace import { Colors } from '../constants/colors';
    # with import { useTheme } from '../context/ThemeContext';
    # Need to handle path relativity
    depth = filepath.count(os.sep) - 1
    if filepath.startswith('.'): depth -= 1
    
    # We can just replace the string based on exactly what's there
    content = re.sub(r"import\s+\{\s*Colors\s*\}\s+from\s+['\"]([^'\"]*)constants/colors['\"];?", 
                     r"import { useTheme } from '\1context/ThemeContext';", content)

    # 2. Wrap StyleSheet.create
    # Find const styles = StyleSheet.create({ ... });
    # Change to const getStyles = (Colors: any) => StyleSheet.create({ ... });
    if 'const styles = StyleSheet.create(' in content:
        content = content.replace('const styles = StyleSheet.create(', 'const getStyles = (Colors: any) => StyleSheet.create(')
    elif 'const styles = StyleSheet.create<any>(' in content:
        content = content.replace('const styles = StyleSheet.create<any>(', 'const getStyles = (Colors: any) => StyleSheet.create<any>(')

    # 3. Inject useTheme inside components
    # Find export default function XYZ() {
    # Or export function XYZ() {
    # Or const XYZ = () => {
    
    # We'll use a regex to find the main component declaration
    component_pattern = r"(export\s+(?:default\s+)?function\s+[A-Za-z0-9_]+\s*\([^)]*\)\s*\{|const\s+[A-Za-z0-9_]+\s*=\s*(?:export\s+)?\([^)]*\)\s*=>\s*\{)"
    
    def inject_hooks(match):
        decl = match.group(1)
        injection = "\n  const { colors: Colors } = useTheme();"
        if 'getStyles' in content:
            injection += "\n  const styles = React.useMemo(() => getStyles(Colors), [Colors]);\n"
        return decl + injection
    
    # Only replace the first occurrence (main component)
    content = re.sub(component_pattern, inject_hooks, content, count=1)
    
    # Make sure React is imported if we use React.useMemo
    if 'React.useMemo' in content and 'import React' not in content:
        content = "import React from 'react';\n" + content

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

refactor_file(r'c:\civic__careee\app\settings.tsx')
print("Done refactoring settings.tsx")
