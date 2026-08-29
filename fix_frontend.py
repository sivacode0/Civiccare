import os
import re

# 1. Update edit-complaint.tsx
edit_path = "c:/civic__careee/app/edit-complaint.tsx"
with open(edit_path, "r", encoding="utf-8") as f:
    edit_content = f.read()

# Change component name
edit_content = edit_content.replace("export default function ReportComplaint()", "export default function EditComplaint()")
edit_content = edit_content.replace("Report Complaint", "Edit Complaint")
edit_content = edit_content.replace("Submit details regarding the civic issue to notify municipal authorities.", "Update the details of your submitted complaint.")

# Add useLocalSearchParams
if "useLocalSearchParams" not in edit_content:
    edit_content = edit_content.replace("import { useRouter } from 'expo-router';", "import { useRouter, useLocalSearchParams } from 'expo-router';")

# Add fetch logic inside component
fetch_logic = """
  const { id } = useLocalSearchParams<{ id: string }>();
  const [initialLoading, setInitialLoading] = useState(true);

  React.useEffect(() => {
    if (!id) return;
    const fetchComplaint = async () => {
      try {
        const data = await complaintService.getComplaintById(id);
        setTitle(data.title);
        setDescription(data.description);
        setCategory(data.category);
        setLocation(data.location || data.address);
        if (data.latitude) setLatitude(data.latitude);
        if (data.longitude) setLongitude(data.longitude);
        setPriority(data.priority as ComplaintPriority);
        if (data.imageUri) setImageUri(data.imageUri);
      } catch (err) {
        setError(handleApiError(err));
      } finally {
        setInitialLoading(false);
      }
    };
    fetchComplaint();
  }, [id]);

  if (initialLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
          <ActivityIndicator size="large" color={Colors.primaryLight} />
        </View>
      </SafeAreaView>
    );
  }
"""
if "const { id } = useLocalSearchParams" not in edit_content:
    edit_content = edit_content.replace("const [titleError, setTitleError] = useState('');", "const [titleError, setTitleError] = useState('');\n" + fetch_logic)

# Replace handleSubmit logic
submit_logic = """
    setLoading(true);
    try {
      await api.put(`/complaints/${id}/citizen`, {
        title: title.trim(),
        description: description.trim(),
        category,
        address: location.trim(),
        latitude,
        longitude,
        imageUri: imageUri || undefined,
      });

      alert('Complaint updated successfully.');
      router.replace('/(tabs)/history');
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
"""
edit_content = re.sub(r'setLoading\(true\);\s*try \{.*?router\.replace\(\'/history\'\);\s*\} catch \(err\) \{.*?\} finally \{.*?\}', submit_logic, edit_content, flags=re.DOTALL)
edit_content = edit_content.replace("Submit Complaint", "Update Complaint")
edit_content = edit_content.replace("import { api }", "")
edit_content = edit_content.replace("import { complaintService }", "import { api }\nimport { complaintService }")

with open(edit_path, "w", encoding="utf-8") as f:
    f.write(edit_content)


# 2. Update complaint-details.tsx
details_path = "c:/civic__careee/app/complaint-details.tsx"
with open(details_path, "r", encoding="utf-8") as f:
    details_content = f.read()

# Add Edit and Delete icons
if "Edit3" not in details_content:
    details_content = details_content.replace(
        "Check\n} from 'lucide-react-native';",
        "Check,\n  Edit3,\n  Trash\n} from 'lucide-react-native';"
    )

# Add edit and delete handlers
handlers = """
  const handleEdit = () => {
    router.push(`/edit-complaint?id=${id}`);
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Complaint",
      "Are you sure you want to delete this complaint? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/complaints/${id}`);
              Alert.alert("Success", "Complaint deleted successfully.");
              router.replace('/(tabs)/history');
            } catch (err) {
              Alert.alert("Error", handleApiError(err));
            }
          }
        }
      ]
    );
  };
"""
if "const handleEdit" not in details_content:
    details_content = details_content.replace("const handleAdminUpdate = async () => {", handlers + "\n  const handleAdminUpdate = async () => {")

# Add Action Buttons UI
buttons_ui = """
          {/* Citizen Actions (Edit / Delete) */}
          {currentUser?.id === complaint.userId && ['SUBMITTED', 'PENDING'].includes(complaint.status) && (
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
              <TouchableOpacity style={[styles.actionButton, { backgroundColor: Colors.primary }]} onPress={handleEdit}>
                <Edit3 size={16} color="#FFF" />
                <Text style={styles.actionButtonText}>Edit Complaint</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionButton, { backgroundColor: Colors.error }]} onPress={handleDelete}>
                <Trash size={16} color="#FFF" />
                <Text style={styles.actionButtonText}>Delete Complaint</Text>
              </TouchableOpacity>
            </View>
          )}
"""
if "Citizen Actions" not in details_content:
    details_content = details_content.replace(
        "          {/* Category and status badge */}",
        buttons_ui + "          {/* Category and status badge */}"
    )

# Add styles for action buttons
if "actionButton:" not in details_content:
    details_content = details_content.replace(
        "  scrollContent: {",
        "  actionButton: {\n    flex: 1,\n    flexDirection: 'row',\n    alignItems: 'center',\n    justifyContent: 'center',\n    paddingVertical: 12,\n    borderRadius: 8,\n    gap: 8,\n  },\n  actionButtonText: {\n    color: '#FFF',\n    fontWeight: '700',\n    fontSize: 14,\n  },\n  scrollContent: {"
    )

with open(details_path, "w", encoding="utf-8") as f:
    f.write(details_content)

print("Frontend update complete.")
