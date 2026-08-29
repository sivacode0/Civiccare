with open('utils/translations.ts', 'r', encoding='utf-8') as f:
    content = f.read()

import re

# Find the keys in English
en_match = re.search(r'en:\s*\{(.*?)\},', content, re.DOTALL)
if en_match:
    en_content = en_match.group(1)
    keys = re.findall(r'(\w+):\s*[\'"].*?[\'"]', en_content)
    
    # Ensure all languages have all keys
    for lang in ['hi', 'te', 'ta', 'kn']:
        lang_match = re.search(fr'{lang}:\s*\{{(.*?)\}}', content, re.DOTALL)
        if lang_match:
            lang_content = lang_match.group(1)
            lang_keys = re.findall(r'(\w+):\s*[\'"].*?[\'"]', lang_content)
            
            missing_keys = [k for k in keys if k not in lang_keys]
            if missing_keys:
                added_lines = ""
                for k in missing_keys:
                    # just use english value with [lang] prefix for now since we don't have real translations
                    # or just use the english word
                    eng_val_match = re.search(fr'{k}:\s*([\'"].*?[\'"])', en_content)
                    if eng_val_match:
                        added_lines += f"\n    {k}: {eng_val_match.group(1)},"
                
                new_lang_content = lang_content + added_lines
                content = content.replace(f"{lang}: {{{lang_content}}}", f"{lang}: {{{new_lang_content}}}")

with open('utils/translations.ts', 'w', encoding='utf-8') as f:
    f.write(content)
print("Patched translations.ts to have all keys across all languages")
