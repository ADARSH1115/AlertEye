import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Constants from 'expo-constants';

interface Friend {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  userId: string;
  isActive: boolean;
  addedAt: string;
}

interface AddFriendData {
  name: string;
  phone?: string;
  email?: string;
  userId: string;
}

interface FriendsState {
  friends: Friend[];
  isLoading: boolean;
  error: string | null;
  addFriend: (friendData: AddFriendData) => Promise<void>;
  removeFriend: (friendId: string) => Promise<void>;
  loadFriends: (userId: string) => Promise<void>;
  sendLocationShare: (friendId: string) => Promise<void>;
  clearError: () => void;
}

const API_BASE_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export const useFriendsStore = create<FriendsState>((set, get) => ({
  friends: [],
  isLoading: false,
  error: null,

  addFriend: async (friendData) => {
    set({ isLoading: true, error: null });
    
    try {
      // For development, use local storage and generate mock ID
      if (__DEV__) {
        const newFriend: Friend = {
          id: `friend_${Date.now()}`,
          ...friendData,
          isActive: true,
          addedAt: new Date().toISOString(),
        };
        
        const currentFriends = get().friends;
        const updatedFriends = [...currentFriends, newFriend];
        
        set({ friends: updatedFriends, isLoading: false });
        
        // Store in AsyncStorage
        await AsyncStorage.setItem(
          `alerteye_friends_${friendData.userId}`,
          JSON.stringify(updatedFriends)
        );
        return;
      }

      // Production API call
      const response = await axios.post(`${API_BASE_URL}/api/friends`, friendData);
      const newFriend = response.data;
      
      const currentFriends = get().friends;
      set({ friends: [...currentFriends, newFriend], isLoading: false });
      
    } catch (error) {
      console.error('Failed to add friend:', error);
      set({ 
        error: 'Failed to add friend', 
        isLoading: false 
      });
      throw error;
    }
  },

  removeFriend: async (friendId) => {
    set({ isLoading: true, error: null });
    
    try {
      const currentFriends = get().friends;
      const updatedFriends = currentFriends.filter(f => f.id !== friendId);
      
      set({ friends: updatedFriends, isLoading: false });
      
      // For development, update local storage
      if (__DEV__) {
        const friend = currentFriends.find(f => f.id === friendId);
        if (friend) {
          await AsyncStorage.setItem(
            `alerteye_friends_${friend.userId}`,
            JSON.stringify(updatedFriends)
          );
        }
        return;
      }

      // Production API call
      await axios.delete(`${API_BASE_URL}/api/friends/${friendId}`);
      
    } catch (error) {
      console.error('Failed to remove friend:', error);
      // Restore the friend if API call failed
      set({ error: 'Failed to remove friend', isLoading: false });
    }
  },

  loadFriends: async (userId) => {
    set({ isLoading: true, error: null });
    
    try {
      // For development, load from AsyncStorage
      if (__DEV__) {
        const storedFriends = await AsyncStorage.getItem(`alerteye_friends_${userId}`);
        const friends = storedFriends ? JSON.parse(storedFriends) : [];
        set({ friends, isLoading: false });
        return;
      }

      // Production API call
      const response = await axios.get(`${API_BASE_URL}/api/friends/${userId}`);
      set({ friends: response.data, isLoading: false });
      
    } catch (error) {
      console.error('Failed to load friends:', error);
      set({ 
        error: 'Failed to load friends', 
        isLoading: false,
        friends: [] 
      });
    }
  },

  sendLocationShare: async (friendId) => {
    try {
      // For development, just simulate success
      if (__DEV__) {
        console.log('Location shared with friend:', friendId);
        return;
      }

      // Production API call
      await axios.post(`${API_BASE_URL}/api/friends/${friendId}/share-location`);
      
    } catch (error) {
      console.error('Failed to share location:', error);
      throw error;
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));