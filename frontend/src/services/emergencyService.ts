import axios from 'axios';
import Constants from 'expo-constants';

const API_BASE_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

interface EmergencyAlert {
  userId: string;
  location: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    timestamp: number;
  } | null;
  silentMode: boolean;
  timestamp: string;
  alertType?: 'panic' | 'violence_detected' | 'manual';
  message?: string;
}

interface EmergencyResponse {
  alertId: string;
  status: 'sent' | 'received' | 'dispatched';
  timestamp: string;
  estimatedResponseTime?: number;
}

class EmergencyService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = `${API_BASE_URL}/api`;
  }

  async sendEmergencyAlert(alert: EmergencyAlert): Promise<EmergencyResponse> {
    try {
      console.log('Sending emergency alert:', alert);
      
      const response = await axios.post(`${this.baseUrl}/emergency/alert`, {
        ...alert,
        alertType: alert.alertType || 'panic',
      });

      console.log('Emergency alert response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to send emergency alert:', error);
      
      // Mock response for development/testing
      if (__DEV__) {
        console.log('Using mock emergency alert response for development');
        return {
          alertId: `mock_${Date.now()}`,
          status: 'sent',
          timestamp: new Date().toISOString(),
          estimatedResponseTime: 300, // 5 minutes
        };
      }
      
      throw new Error('Failed to send emergency alert');
    }
  }

  async getAlertStatus(alertId: string): Promise<EmergencyResponse> {
    try {
      const response = await axios.get(`${this.baseUrl}/emergency/alert/${alertId}`);
      return response.data;
    } catch (error) {
      console.error('Failed to get alert status:', error);
      throw new Error('Failed to get alert status');
    }
  }

  async cancelAlert(alertId: string): Promise<boolean> {
    try {
      await axios.put(`${this.baseUrl}/emergency/alert/${alertId}/cancel`);
      return true;
    } catch (error) {
      console.error('Failed to cancel alert:', error);
      return false;
    }
  }

  async getEmergencyHistory(userId: string): Promise<EmergencyAlert[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/emergency/history/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Failed to get emergency history:', error);
      return [];
    }
  }

  // Mock violence detection API (placeholder for future ML integration)
  async reportViolenceDetection(
    location: { latitude: number; longitude: number },
    confidence: number,
    videoData?: string
  ): Promise<EmergencyResponse> {
    const alert: EmergencyAlert = {
      userId: 'system',
      location: {
        ...location,
        timestamp: Date.now(),
      },
      silentMode: true, // Violence detection is always silent
      timestamp: new Date().toISOString(),
      alertType: 'violence_detected',
      message: `Violence detected with ${confidence}% confidence`,
    };

    return this.sendEmergencyAlert(alert);
  }
}

export const emergencyService = new EmergencyService();

// Export individual functions for easier usage
export const sendEmergencyAlert = (alert: EmergencyAlert) => 
  emergencyService.sendEmergencyAlert(alert);

export const getAlertStatus = (alertId: string) => 
  emergencyService.getAlertStatus(alertId);

export const cancelAlert = (alertId: string) => 
  emergencyService.cancelAlert(alertId);

export const getEmergencyHistory = (userId: string) => 
  emergencyService.getEmergencyHistory(userId);