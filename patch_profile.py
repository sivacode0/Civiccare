with open('app/(tabs)/profile.tsx', 'r') as f:
    content = f.read()

# Replace the stats state
state_old = "const [stats, setStats] = useState({ totalComplaints: 0, resolved: 0 });"
state_new = "const [stats, setStats] = useState({ reported: 0, resolved: 0, pending: 0, confirmed: 0 });"
if state_old in content:
    content = content.replace(state_old, state_new)

# Replace the fetch logic
fetch_old = """      const statsData = await complaintService.getStats();
      setStats({
        totalComplaints: statsData.totalComplaints,
        resolved: statsData.resolved,
      });"""
fetch_new = """      // Fetch user specific stats
      try {
        const response = await fetch('http://localhost:8000/users/me/stats', {
          headers: { 'Authorization': `Bearer ${user?.token}` }
        });
        const statsData = await response.json();
        setStats({
          reported: statsData.reported || 0,
          resolved: statsData.resolved || 0,
          pending: statsData.pending || 0,
          confirmed: statsData.confirmed || 0,
        });
      } catch (err) {
        // Fallback or handle error
        console.error(err);
      }"""
if fetch_old in content:
    content = content.replace(fetch_old, fetch_new)

# Replace the UI
ui_old = """            <View style={styles.statBox}>
              {loadingStats ? (
                <ActivityIndicator size="small" color={Colors.primaryLight} />
              ) : (
                <Text style={styles.statVal}>{stats.totalComplaints}</Text>
              )}
              <Text style={styles.statLabel}>Issues Reported</Text>
            </View>
            
            <View style={styles.statBox}>
              {loadingStats ? (
                <ActivityIndicator size="small" color={Colors.success} />
              ) : (
                <Text style={[styles.statVal, { color: Colors.success }]}>{stats.resolved}</Text>
              )}
              <Text style={styles.statLabel}>Issues Resolved</Text>
            </View>"""
ui_new = """            <View style={styles.statBox}>
              {loadingStats ? (
                <ActivityIndicator size="small" color={Colors.primaryLight} />
              ) : (
                <Text style={styles.statVal}>{stats.reported}</Text>
              )}
              <Text style={styles.statLabel}>Reported</Text>
            </View>
            
            <View style={styles.statBox}>
              {loadingStats ? (
                <ActivityIndicator size="small" color={Colors.success} />
              ) : (
                <Text style={[styles.statVal, { color: Colors.success }]}>{stats.resolved}</Text>
              )}
              <Text style={styles.statLabel}>Resolved</Text>
            </View>
            
            <View style={styles.statBox}>
              {loadingStats ? (
                <ActivityIndicator size="small" color={Colors.warning} />
              ) : (
                <Text style={[styles.statVal, { color: Colors.warning }]}>{stats.pending}</Text>
              )}
              <Text style={styles.statLabel}>Pending</Text>
            </View>
            
            <View style={styles.statBox}>
              {loadingStats ? (
                <ActivityIndicator size="small" color={Colors.primaryLight} />
              ) : (
                <Text style={[styles.statVal, { color: Colors.primaryLight }]}>{stats.confirmed}</Text>
              )}
              <Text style={styles.statLabel}>Confirmed</Text>
            </View>"""
if ui_old in content:
    content = content.replace(ui_old, ui_new)
    
if "Your Contributions" in content:
    content = content.replace("Your Contributions", "My Civic Impact")

with open('app/(tabs)/profile.tsx', 'w') as f:
    f.write(content)
print("Patched profile.tsx for My Civic Impact")
