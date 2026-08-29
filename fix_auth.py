import os

def replace_in_file(filepath, replacements, import_depth="../"):
    if not os.path.exists(filepath):
        print(f"File not found: {filepath}")
        return
        
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()
        
    if "useLanguage" not in content:
        content = content.replace(
            "import { useTheme }", 
            f"import {{ useLanguage }} from '{import_depth}context/LanguageContext';\nimport {{ useTheme }}"
        )
        content = content.replace("const { colors: Colors } = useTheme();", "const { colors: Colors } = useTheme();\n  const { t } = useLanguage();")
        
    for old, new in replacements:
        content = content.replace(old, new)
        
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"Updated {filepath}")

replace_in_file("c:/civic__careee/app/login.tsx", [
    (">Login<", ">{t('Login')}<"),
    (">Welcome Back<", ">{t('Welcome')}<"),
    ("title=\"Login\"", "title={t('Login')}"),
    (">Forgot Password?<", ">{t('ForgotPassword')}<"),
    ("placeholder=\"Email Address\"", "placeholder={t('Email')}"),
])

replace_in_file("c:/civic__careee/app/register.tsx", [
    (">Register<", ">{t('Register')}<"),
    ("title=\"Register\"", "title={t('Register')}"),
    ("placeholder=\"Email Address\"", "placeholder={t('Email')}"),
    ("placeholder=\"Full Name\"", "placeholder={t('Name')}"),
    ("placeholder=\"Phone Number\"", "placeholder={t('Phone')}"),
])
