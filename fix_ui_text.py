import os

def replace_in_file(filepath, replacements, add_import=True, import_depth="../../"):
    if not os.path.exists(filepath):
        print(f"File not found: {filepath}")
        return
        
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()
        
    if add_import and "useLanguage" not in content:
        content = content.replace(
            "import { useTheme }", 
            f"import {{ useLanguage }} from '{import_depth}context/LanguageContext';\nimport {{ useTheme }}"
        )
        # inject const { t } = useLanguage();
        content = content.replace("const { colors: Colors } = useTheme();", "const { colors: Colors } = useTheme();\n  const { t } = useLanguage();")
        
    for old, new in replacements:
        content = content.replace(old, new)
        
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"Updated {filepath}")

# 1. index.tsx
replace_in_file("c:/civic__careee/app/(tabs)/index.tsx", [
    (">{getGreeting()}<", ">{t('greeting')}<"),
    (">Total<", ">{t('Total')}<"),
    (">Pending<", ">{t('Pending')}<"),
    (">In Progress<", ">{t('inProgress')}<"),
    (">Resolved<", ">{t('resolved')}<"),
    (">Quick Actions<", ">{t('QuickActions')}<"),
    (">Your Complaint Overview<", ">{t('YourComplaintOverview')}<"),
    (">Report Complaint<", ">{t('reportIssue')}<"),
    (">Nearby Issues (5 km)<", ">{t('nearbyServices')}<"),
    (">Recent Complaints<", ">{t('RecentComplaints')}<"),
    (">No complaints yet<", ">{t('NoComplaints')}<"),
    (">View All<", ">{t('viewAll')}<"),
    ("placeholder=\"Search by title, category, or location...\"", "placeholder={t('Search')}"),
    (">Track Status<", ">{t('History')}<"),
    (">Submit Complaint<", ">{t('SubmitComplaint')}<"),
    ("actionTitle={searchQuery ? undefined : \"Submit Complaint\"}", "actionTitle={searchQuery ? undefined : t('SubmitComplaint')}"),
])

# 2. report.tsx
replace_in_file("c:/civic__careee/app/(tabs)/report.tsx", [
    (">Report Complaint<", ">{t('reportIssue')}<"),
    (">Submit Complaint<", ">{t('SubmitComplaint')}<"),
    (">Submit details regarding the civic issue to notify municipal authorities.<", ">{t('ReportAnIssue')}<"),
    ("label=\"Complaint Title\"", "label={t('Title')}"),
    ("label=\"Detailed Description\"", "label={t('Description')}"),
    (">Category<", ">{t('Category')}<"),
    (">Incident Location<", ">{t('Location')}<"),
    (">Evidence Photo<", ">{t('UploadPhoto')}<"),
    (">Take Photo<", ">{t('UploadPhoto')}<"),
    (">Choose Gallery<", ">{t('UploadPhoto')}<"),
    (">Change<", ">{t('ChangePhoto')}<"),
    (">Remove<", ">{t('RemovePhoto')}<"),
    ("title=\"Submit Complaint\"", "title={t('SubmitComplaint')}"),
    (">Select Category<", ">{t('Category')}<"),
    ("title=\"Close\"", "title={t('Cancel')}"),
])

# 3. history.tsx
replace_in_file("c:/civic__careee/app/(tabs)/history.tsx", [
    (">My Complaints<", ">{t('History')}<"),
    (">No Complaints Found<", ">{t('NoComplaints')}<"),
    (">All<", ">{t('totalIssues')}<"),
    (">Pending<", ">{t('Pending')}<"),
    (">In Progress<", ">{t('inProgress')}<"),
    (">Resolved<", ">{t('resolved')}<"),
    (">Rejected<", ">{t('Rejected')}<"),
])

# 4. profile.tsx
replace_in_file("c:/civic__careee/app/(tabs)/profile.tsx", [
    (">Profile<", ">{t('Profile')}<"),
    (">Edit Profile<", ">{t('EditProfile')}<"),
    ("label=\"Full Name\"", "label={t('Name')}"),
    ("label=\"Email Address\"", "label={t('Email')}"),
    ("label=\"Phone Number\"", "label={t('Phone')}"),
    ("label=\"Home Address\"", "label={t('Address')}"),
    ("label=\"City\"", "label={t('City')}"),
    ("title=\"Save Changes\"", "title={t('Save')}"),
    (">Settings<", ">{t('Settings')}<"),
    (">Sign Out<", ">{t('SignOut')}<"),
    (">Change Photo<", ">{t('ChangePhoto')}<"),
    (">Remove Photo<", ">{t('DeletePhoto')}<"),
    (">Cancel<", ">{t('Cancel')}<"),
])

# 5. settings.tsx
replace_in_file("c:/civic__careee/app/settings.tsx", [
    (">Settings<", ">{t('Settings')}<"),
    (">Language<", ">{t('Language')}<"),
    (">Push Notifications<", ">{t('Notifications')}<"),
    (">Dark Mode<", ">{t('DarkMode')}<"),
], add_import=True, import_depth="../")

# 6. complaint-details.tsx
replace_in_file("c:/civic__careee/app/complaint-details.tsx", [
    (">Complaint Details<", ">{t('ComplaintDetails')}<"),
    (">Description<", ">{t('Description')}<"),
    (">Location<", ">{t('Location')}<"),
    (">Evidence Image<", ">{t('UploadPhoto')}<"),
    (">Edit Complaint<", ">{t('EditComplaint')}<"),
    (">Delete Complaint<", ">{t('DeleteComplaint')}<"),
    (">Update Ticket Status<", ">{t('Status')}<"),
], add_import=True, import_depth="../")

# 7. edit-complaint.tsx
replace_in_file("c:/civic__careee/app/edit-complaint.tsx", [
    (">Edit Complaint<", ">{t('EditComplaint')}<"),
    (">Update the details of your submitted complaint.<", ">{t('ReportAnIssue')}<"),
    ("label=\"Complaint Title\"", "label={t('Title')}"),
    ("label=\"Detailed Description\"", "label={t('Description')}"),
    (">Category<", ">{t('Category')}<"),
    (">Incident Location<", ">{t('Location')}<"),
    (">Evidence Photo<", ">{t('UploadPhoto')}<"),
    (">Take Photo<", ">{t('UploadPhoto')}<"),
    (">Choose Gallery<", ">{t('UploadPhoto')}<"),
    (">Change<", ">{t('ChangePhoto')}<"),
    (">Remove<", ">{t('RemovePhoto')}<"),
    ("title=\"Update Complaint\"", "title={t('EditComplaint')}"),
    (">Select Category<", ">{t('Category')}<"),
    ("title=\"Close\"", "title={t('Cancel')}"),
], add_import=True, import_depth="../")

# 8. _layout.tsx (tabs) - To update tab bar labels
replace_in_file("c:/civic__careee/app/(tabs)/_layout.tsx", [
    ("title: 'Home',", "title: t('Home'),"),
    ("title: 'Report',", "title: t('reportIssue'),"),
    ("title: 'History',", "title: t('History'),"),
    ("title: 'Profile',", "title: t('Profile'),"),
], add_import=True, import_depth="../../")

