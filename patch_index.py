with open('app/(tabs)/index.tsx', 'r') as f:
    content = f.read()

imports_patch = """import * as Location from 'expo-location';
import { MapPin, AlertTriangle } from 'lucide-react-native';"""

if "import * as Location" not in content:
    content = content.replace("import { FilePlus2, ListFilter, ClipboardCheck, ArrowRight } from 'lucide-react-native';", "import { FilePlus2, ListFilter, ClipboardCheck, ArrowRight, MapPin, AlertTriangle } from 'lucide-react-native';\nimport * as Location from 'expo-location';")

state_patch = """
  const [nearbyComplaints, setNearbyComplaints] = useState<Complaint[]>([]);
  const [locationPermitted, setLocationPermitted] = useState(false);
"""

if "nearbyComplaints" not in content:
    content = content.replace("const [error, setError] = useState('');", "const [error, setError] = useState('');\n  const [nearbyComplaints, setNearbyComplaints] = useState<Complaint[]>([]);\n  const [locationPermitted, setLocationPermitted] = useState(false);")

fetch_patch = """
      // Fetch user complaints
      const complaintsData = await complaintService.getComplaints(user?.id);
      setComplaints(complaintsData);

      // Fetch nearby complaints
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          setLocationPermitted(true);
          const currentLoc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          const nearby = await complaintService.getNearbyComplaints(currentLoc.coords.latitude, currentLoc.coords.longitude, 5.0);
          setNearbyComplaints(nearby);
        }
      } catch (locErr) {
        console.log("Location fetch error:", locErr);
      }
"""

if "getNearbyComplaints" not in content:
    content = content.replace("""      // Fetch user complaints
      const complaintsData = await complaintService.getComplaints(user?.id);
      setComplaints(complaintsData);""", fetch_patch)

nearby_ui_patch = """
        {/* Nearby Complaints */}
        <View style={styles.recentHeader}>
          <Text style={styles.sectionTitle}>Nearby Issues (5 km)</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="small" color={Colors.primaryLight} style={styles.loader} />
        ) : !locationPermitted ? (
          <EmptyState 
            title="Location Required" 
            description="Enable location services to see civic issues reported near you."
          />
        ) : nearbyComplaints.length === 0 ? (
          <EmptyState 
            title="No nearby issues" 
            description="No reported issues found nearby."
          />
        ) : (
          nearbyComplaints.slice(0, 3).map((complaint) => (
            <ComplaintCard 
              key={`nearby-${complaint.id}`}
              complaint={complaint}
              onPress={() => router.push({
                pathname: '/complaint-details',
                params: { id: complaint.id }
              })}
            />
          ))
        )}

        {/* Recent Complaints */}
"""

if "Nearby Issues (5 km)" not in content:
    content = content.replace("{/* Recent Complaints */}", nearby_ui_patch)

with open('app/(tabs)/index.tsx', 'w') as f:
    f.write(content)
print("Patched index.tsx for Nearby Issues")
