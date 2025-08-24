import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';

const { width } = Dimensions.get('window');

export default function Map() {
  const [isSharing, setIsSharing] = useState(false);
  const [mockLocation, setMockLocation] = useState<any>(null);
  const { user, isGuest } = useAuthStore();

  useEffect(() => {
    // Mock location for demo
    setMockLocation({
      latitude: 37.7749,
      longitude: -122.4194,
      accuracy: 10,
      timestamp: Date.now(),
    });
  }, []);

  const handleShareLocation = async () => {
    if (isGuest) {
      Alert.alert(
        'Account Required',
        'Please create an account to share location with friends.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      setIsSharing(true);
      
      // Mock location sharing
      Alert.alert(
        'Location Shared',
        'Your current location has been shared with your emergency contacts.'
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to share location');
    } finally {
      setIsSharing(false);
    }
  };

  const formatLocation = () => {
    if (!mockLocation) return 'Location unavailable';
    
    return `${mockLocation.latitude.toFixed(6)}, ${mockLocation.longitude.toFixed(6)}`;
  };

  const formatTimestamp = () => {
    if (!mockLocation) return '';
    
    return new Date(mockLocation.timestamp).toLocaleString();
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Text style={styles.title}>Location & Maps</Text>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={() => {
            // Refresh mock location
            setMockLocation({
              latitude: 37.7749 + (Math.random() - 0.5) * 0.01,
              longitude: -122.4194 + (Math.random() - 0.5) * 0.01,
              accuracy: 10,
              timestamp: Date.now(),
            });
          }}
          disabled={false}
        >
          <MaterialIcons 
            name="refresh" 
            size={24} 
            color="#FFFFFF" 
          />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContainer}>
        
        {/* Map Placeholder */}
        <View style={styles.mapContainer}>
          <View style={styles.mapPlaceholder}>
            <MaterialIcons name="map" size={48} color="#6B7280" />
            <Text style={styles.mapPlaceholderText}>Interactive Map</Text>
            <Text style={styles.mapSubtitle}>
              MapLibre integration coming soon
            </Text>
            
            {mockLocation && (
              <View style={styles.locationPin}>
                <MaterialIcons name="location-on" size={32} color="#DC2626" />
                <Text style={styles.pinText}>You are here</Text>
              </View>
            )}
          </View>
        </View>

        {/* Location Info */}
        <View style={styles.locationInfo}>
          <View style={styles.infoHeader}>
            <MaterialIcons name="location-on" size={24} color="#DC2626" />
            <Text style={styles.infoTitle}>Current Location</Text>
          </View>
          
          <View style={styles.infoContent}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Coordinates:</Text>
              <Text style={styles.infoValue}>{formatLocation()}</Text>
            </View>
            
            {mockLocation?.accuracy && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Accuracy:</Text>
                <Text style={styles.infoValue}>{Math.round(mockLocation.accuracy)}m</Text>
              </View>
            )}
            
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Last Updated:</Text>
              <Text style={styles.infoValue}>{formatTimestamp()}</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleShareLocation}
            disabled={isSharing || !mockLocation}
          >
            <MaterialIcons name="share" size={24} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>
              {isSharing ? 'Sharing...' : 'Share Location'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.emergencyButton]}
            onPress={() => {
              Alert.alert(
                'Emergency Location',
                'This will immediately share your location with emergency contacts and security personnel.',
                [
                  { text: 'Cancel' },
                  { text: 'Share', onPress: handleShareLocation }
                ]
              );
            }}
            disabled={!mockLocation}
          >
            <MaterialIcons name="emergency" size={24} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>Emergency Share</Text>
          </TouchableOpacity>
        </View>

        {/* Features List */}
        <View style={styles.featuresContainer}>
          <Text style={styles.featuresTitle}>Location Features</Text>
          
          <FeatureItem
            icon="location-history"
            title="Location History"
            description="View your recent locations and movement patterns"
            available={!isGuest}
          />
          
          <FeatureItem
            icon="group-location-on"
            title="Friend Tracking"
            description="See trusted friends' locations when shared"
            available={!isGuest}
          />
          
          <FeatureItem
            icon="security"
            title="Safe Zones"
            description="Set up alerts when entering/leaving safe areas"
            available={false}
            comingSoon={true}
          />
          
          <FeatureItem
            icon="route"
            title="Route Sharing"
            description="Share your planned route with contacts"
            available={false}
            comingSoon={true}
          />
        </View>

        {isGuest && (
          <View style={styles.guestNotice}>
            <MaterialIcons name="info" size={20} color="#F59E0B" />
            <Text style={styles.guestNoticeText}>
              Sign up to unlock location history, friend tracking, and advanced safety features.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

interface FeatureItemProps {
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  description: string;
  available: boolean;
  comingSoon?: boolean;
}

function FeatureItem({ icon, title, description, available, comingSoon }: FeatureItemProps) {
  return (
    <View style={[styles.featureItem, !available && styles.featureItemDisabled]}>
      <View style={styles.featureIcon}>
        <MaterialIcons 
          name={icon} 
          size={24} 
          color={available ? '#DC2626' : '#6B7280'} 
        />
      </View>
      <View style={styles.featureContent}>
        <View style={styles.featureTitleContainer}>
          <Text style={[styles.featureTitle, !available && styles.featureTitleDisabled]}>
            {title}
          </Text>
          {comingSoon && (
            <View style={styles.comingSoonBadge}>
              <Text style={styles.comingSoonText}>Soon</Text>
            </View>
          )}
        </View>
        <Text style={[styles.featureDescription, !available && styles.featureDescriptionDisabled]}>
          {description}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1F2937',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  refreshButton: {
    width: 44,
    height: 44,
    backgroundColor: '#374151',
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  mapContainer: {
    marginBottom: 24,
  },
  mapPlaceholder: {
    height: 200,
    backgroundColor: '#374151',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#4B5563',
    borderStyle: 'dashed',
    position: 'relative',
  },
  mapPlaceholderText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#9CA3AF',
    marginTop: 8,
  },
  mapSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  locationPin: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    alignItems: 'center',
  },
  pinText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600',
    marginTop: 4,
  },
  locationInfo: {
    backgroundColor: '#374151',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  infoContent: {
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },
  actionsContainer: {
    gap: 12,
    marginBottom: 32,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  emergencyButton: {
    backgroundColor: '#DC2626',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  featuresContainer: {
    marginBottom: 24,
  },
  featuresTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#374151',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  featureItemDisabled: {
    backgroundColor: '#2D3748',
  },
  featureIcon: {
    width: 48,
    height: 48,
    backgroundColor: '#FEE2E2',
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  featureContent: {
    flex: 1,
  },
  featureTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  featureTitleDisabled: {
    color: '#6B7280',
  },
  featureDescription: {
    fontSize: 14,
    color: '#9CA3AF',
    lineHeight: 20,
  },
  featureDescriptionDisabled: {
    color: '#4B5563',
  },
  comingSoonBadge: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 8,
  },
  comingSoonText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  guestNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#451A03',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  guestNoticeText: {
    fontSize: 12,
    color: '#F59E0B',
    marginLeft: 8,
    flex: 1,
    lineHeight: 16,
  },
});