import React from 'react';
import { View, Text, StyleSheet, Image, useWindowDimensions, Platform } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Complaint } from '../types/complaint';
import StatusBadge from './StatusBadge';
import { MapPin, Calendar, AlertTriangle } from 'lucide-react-native';
import Card from './Card';
import { resolveImageUrl } from '../utils/image';

interface ComplaintCardProps {
  complaint: Complaint;
  onPress: () => void;
}

export default function ComplaintCard({ complaint, onPress }: ComplaintCardProps) {
  const { colors: Colors } = useTheme();
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width >= 768;
  const styles = React.useMemo(() => getStyles(Colors, isDesktopWeb), [Colors, isDesktopWeb]);

  const formattedDate = new Date(complaint.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Critical':
      case 'High':
        return Colors.error;
      case 'Medium':
        return Colors.warning;
      case 'Low':
      default:
        return Colors.success;
    }
  };

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.category} numberOfLines={1}>{complaint.category}</Text>
        <StatusBadge status={complaint.status} />
      </View>

      <Text style={styles.title} numberOfLines={1}>
        {complaint.title}
      </Text>

      <Text style={styles.description} numberOfLines={2}>
        {complaint.description}
      </Text>

      {complaint.imageUri && (() => {
        const constructedUri = resolveImageUrl(complaint.imageUri);
          
        console.log(`[Diagnostic] Complaint ID: ${complaint.id}`);
        console.log(`[Diagnostic] Stored image path: ${complaint.imageUri}`);
        console.log(`[Diagnostic] Constructed image URL: ${constructedUri}`);
        
        return (
          <Image 
            source={{ uri: constructedUri }} 
            style={styles.image as any} 
            resizeMode="cover"
            onLoad={() => console.log(`[Diagnostic] Image loaded successfully: ${constructedUri}`)}
            onError={(e) => console.log(`[Diagnostic] Image failed to load: ${constructedUri}, error:`, e.nativeEvent)}
          />
        );
      })()}

      <View style={styles.divider} />

      <View style={styles.footer}>
        <View style={styles.metaItem}>
          <MapPin size={13} color={Colors.secondaryText} />
          <Text style={styles.metaText} numberOfLines={1}>
            {complaint.location}
          </Text>
        </View>

        <View style={styles.footerRow}>
          <View style={styles.metaItem}>
            <Calendar size={13} color={Colors.secondaryText} />
            <Text style={styles.metaText}>{formattedDate}</Text>
          </View>

          <View style={styles.priorityContainer}>
            <AlertTriangle size={13} color={getPriorityColor(complaint.priority)} />
            <Text style={[styles.priorityText, { color: getPriorityColor(complaint.priority) }]}>
              {complaint.priority}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
}

const getStyles = (Colors: any, isDesktopWeb: boolean) => StyleSheet.create({
  card: {
    padding: isDesktopWeb ? 16 : 12,
    marginBottom: isDesktopWeb ? 12 : 10,
    borderRadius: isDesktopWeb ? 16 : 12,
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  category: {
    fontSize: isDesktopWeb ? 12 : 11,
    fontWeight: '800',
    color: Colors.primaryLight,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontSize: isDesktopWeb ? 18 : 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  description: {
    fontSize: isDesktopWeb ? 14 : 13,
    color: Colors.secondaryText,
    lineHeight: isDesktopWeb ? 20 : 18,
    marginBottom: 10,
  },
  image: {
    width: '100%',
    height: isDesktopWeb ? 150 : 120,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: Colors.secondaryCard,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginBottom: 10,
  },
  footer: {
    gap: 6,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  metaText: {
    fontSize: 11,
    color: Colors.secondaryText,
    flex: 1,
  },
  priorityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
