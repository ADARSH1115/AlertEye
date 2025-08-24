import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';

const { width } = Dimensions.get('window');

export default function Emergency() {
  const [isEmergencyActive, setIsEmergencyActive] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [silentMode, setSilentMode] = useState(false);
  const { user, isGuest } = useAuthStore();

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (countdown > 0) {
      interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            triggerEmergencyAlert();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [countdown]);

  const handleEmergencyPress = () => {
    if (isEmergencyActive) {
      // Cancel emergency
      setIsEmergencyActive(false);
      setCountdown(0);
      Vibration.cancel();
      return;
    }

    if (silentMode) {
      // Silent mode - immediate alert
      triggerEmergencyAlert();
    } else {
      // Normal mode - 3 second countdown
      setIsEmergencyActive(true);
      setCountdown(3);
      Vibration.vibrate([0, 200, 100, 200]);
    }
  };

  const triggerEmergencyAlert = async () => {
    try {
      setIsEmergencyActive(false);
      setCountdown(0);

      // Mock emergency alert for now
      console.log('Emergency alert triggered:', {
        userId: user?.id || 'guest',
        silentMode,
        timestamp: new Date().toISOString(),
      });

      // Show confirmation
      Alert.alert(
        'Emergency Alert Sent',
        silentMode 
          ? 'Silent alert sent to security and emergency contacts.'
          : 'Emergency alert sent with your location to security personnel and emergency contacts.',
        [{ text: 'OK' }]
      );

    } catch (error) {
      console.error('Emergency alert failed:', error);
      Alert.alert(
        'Alert Failed',
        'Failed to send emergency alert. Please call emergency services directly.',
        [
          { text: 'Call 911', onPress: () => {/* TODO: Direct dial */ }},
          { text: 'Retry', onPress: triggerEmergencyAlert },
          { text: 'Cancel' }
        ]
      );
    }
  };

  const getEmergencyButtonText = () => {
    if (countdown > 0) return `${countdown}`;
    if (isEmergencyActive) return 'CANCEL';
    return 'EMERGENCY';
  };

  const getEmergencyButtonStyle = () => {
    if (countdown > 0) {
      return [styles.emergencyButton, styles.countdownButton];
    }
    if (isEmergencyActive) {
      return [styles.emergencyButton, styles.cancelButton];
    }
    return styles.emergencyButton;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Text style={styles.title}>AlertEye</Text>
        <View style={styles.statusContainer}>
          <View style={[styles.statusDot, { backgroundColor: '#10B981' }]} />
          <Text style={styles.statusText}>System Ready</Text>
        </View>
      </View>

      <View style={styles.modeContainer}>
        <TouchableOpacity
          style={[styles.modeButton, !silentMode && styles.modeButtonActive]}
          onPress={() => setSilentMode(false)}
        >
          <MaterialIcons 
            name="volume-up" 
            size={24} 
            color={!silentMode ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[styles.modeText, !silentMode && styles.modeTextActive]}>
            Standard
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeButton, silentMode && styles.modeButtonActive]}
          onPress={() => setSilentMode(true)}
        >
          <MaterialIcons 
            name="volume-off" 
            size={24} 
            color={silentMode ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[styles.modeText, silentMode && styles.modeTextActive]}>
            Silent
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.emergencyContainer}>
        <TouchableOpacity
          style={getEmergencyButtonStyle()}
          onPress={handleEmergencyPress}
          activeOpacity={0.8}
        >
          <View style={styles.emergencyButtonInner}>
            {countdown > 0 ? (
              <Text style={styles.countdownText}>{countdown}</Text>
            ) : (
              <>
                <MaterialIcons 
                  name={isEmergencyActive ? 'close' : 'emergency'} 
                  size={48} 
                  color="#FFFFFF" 
                />
                <Text style={styles.emergencyButtonText}>
                  {getEmergencyButtonText()}
                </Text>
              </>
            )}
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.instructionsContainer}>
        <Text style={styles.instructionsTitle}>How it works:</Text>
        <Text style={styles.instructionsText}>
          {silentMode 
            ? '• Tap once to send silent alert immediately\n• No countdown or sounds\n• Alerts sent discreetly to contacts'
            : '• Press and hold for 3 seconds\n• Alerts sent with location to security\n• Tap "CANCEL" to stop if pressed by mistake'
          }
        </Text>
      </View>

      {isGuest && (
        <View style={styles.guestNotice}>
          <MaterialIcons name="info" size={20} color="#F59E0B" />
          <Text style={styles.guestNoticeText}>
            Guest mode: Limited to emergency services. Sign up to add trusted friends.
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1F2937',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  modeContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    marginBottom: 48,
    gap: 12,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#374151',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  modeButtonActive: {
    backgroundColor: '#DC2626',
    borderColor: '#EF4444',
  },
  modeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 8,
  },
  modeTextActive: {
    color: '#FFFFFF',
  },
  emergencyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emergencyButton: {
    width: Math.min(width - 80, 280),
    height: Math.min(width - 80, 280),
    borderRadius: Math.min(width - 80, 280) / 2,
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 16,
  },
  countdownButton: {
    backgroundColor: '#F59E0B',
  },
  cancelButton: {
    backgroundColor: '#6B7280',
  },
  emergencyButtonInner: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emergencyButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 8,
    textAlign: 'center',
  },
  countdownText: {
    fontSize: 72,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  instructionsContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 14,
    color: '#9CA3AF',
    lineHeight: 20,
  },
  guestNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#451A03',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 24,
    marginBottom: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  guestNoticeText: {
    fontSize: 12,
    color: '#F59E0B',
    marginLeft: 8,
    flex: 1,
  },
});