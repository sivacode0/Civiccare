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
        return (
          <Image 
            source={{ uri: constructedUri }} 
            style={styles.image as any} 
            resizeMode="cover"
          />
        );
      })()}

      <View style={styles.divider} />

      <View style={styles.footer}>
        <View style={styles.metaItem}>
          <MapPin size={12} color={Colors.secondaryText} />
          <Text style={styles.metaText} numberOfLines={1}>
            {complaint.location}
          </Text>
        </View>

        <View style={styles.footerRow}>
          <View style={styles.metaItem}>
            <Calendar size={12} color={Colors.secondaryText} />
            <Text style={styles.metaText}>{formattedDate}</Text>
          </View>

          <View style={styles.priorityContainer}>
            <AlertTriangle size={12} color={getPriorityColor(complaint.priority)} />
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
    padding: isDesktopWeb ? 16 : 14,
    marginBottom: 10,
    borderRadius: 12, // Modest corner radius per Style 8
    width: '100%',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  category: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3B82F6', // Muted Blue Accent
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontSize: isDesktopWeb ? 16 : 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    color: Colors.secondaryText,
    lineHeight: 18,
    marginBottom: 8,
  },
  image: {
    width: '100%',
    height: isDesktopWeb ? 150 : 120,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: Colors.secondaryCard,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 8,
  },
  footer: {
    gap: 4,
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
