import os

filepath = 'c:/civic__careee/app/(tabs)/notifications.tsx'
if os.path.exists(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    if 'useLanguage' not in content:
        content = content.replace("import { useTheme }", "import { useLanguage } from '../../context/LanguageContext';\nimport { useTheme }")
        content = content.replace("const { colors: Colors } = useTheme();", "const { colors: Colors } = useTheme();\n  const { t } = useLanguage();")
    
    content = content.replace(">Notifications<", ">{t('Notifications')}<")
    content = content.replace('title="No notifications"', 'title={t("NoNotifications")}')
    
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    print('Updated notifications')
else:
    print('File not found')
