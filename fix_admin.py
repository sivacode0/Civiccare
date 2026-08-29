import os

def replace_in_file(filepath, replacements, import_depth="../../"):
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

replace_in_file("c:/civic__careee/app/admin/dashboard.tsx", [
    (">Admin Dashboard<", ">{t('AdminDashboard')}<"),
    (">Total Users<", ">{t('TotalUsers')}<"),
    (">Total Complaints<", ">{t('TotalComplaints')}<"),
    (">Pending<", ">{t('Pending')}<"),
    (">In Progress<", ">{t('inProgress')}<"),
    (">Resolved<", ">{t('resolved')}<"),
    (">Rejected<", ">{t('Rejected')}<"),
    (">Manage Users<", ">{t('Users')}<"),
    (">Manage Complaints<", ">{t('Complaints')}<"),
    (">Sign Out<", ">{t('SignOut')}<"),
    (">Users<", ">{t('Users')}<"),
    (">Complaints<", ">{t('Complaints')}<"),
])

replace_in_file("c:/civic__careee/app/admin/users.tsx", [
    (">Users<", ">{t('Users')}<"),
    (">Admin Dashboard<", ">{t('AdminDashboard')}<"),
    ("placeholder=\"Search users...\"", "placeholder={t('Search')}"),
])

replace_in_file("c:/civic__careee/app/admin/complaints.tsx", [
    (">Complaints<", ">{t('Complaints')}<"),
    (">Admin Dashboard<", ">{t('AdminDashboard')}<"),
    ("placeholder=\"Search complaints...\"", "placeholder={t('Search')}"),
    (">Filter by Status<", ">{t('Filter')}<"),
])
