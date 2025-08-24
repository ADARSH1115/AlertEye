import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  emergencyContacts?: string[];
}

interface AuthState {
  user: User | null;
  isGuest: boolean;
  token: string | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  setGuestMode: (isGuest: boolean) => void;
  signOut: () => void;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isGuest: false,
  token: null,
  isLoading: true,

  setUser: (user) => {
    set({ user });
    if (user) {
      AsyncStorage.setItem('alerteye_user', JSON.stringify(user));
    } else {
      AsyncStorage.removeItem('alerteye_user');
    }
  },

  setToken: (token) => {
    set({ token });
    if (token) {
      AsyncStorage.setItem('alerteye_token', token);
    } else {
      AsyncStorage.removeItem('alerteye_token');
    }
  },

  setGuestMode: (isGuest) => {
    set({ isGuest });
    AsyncStorage.setItem('alerteye_guest', JSON.stringify(isGuest));
  },

  signOut: () => {
    set({ user: null, token: null, isGuest: false });
    AsyncStorage.multiRemove(['alerteye_user', 'alerteye_token', 'alerteye_guest']);
  },

  hydrate: async () => {
    try {
      const [userStr, token, guestStr] = await AsyncStorage.multiGet([
        'alerteye_user',
        'alerteye_token',
        'alerteye_guest',
      ]);

      const user = userStr[1] ? JSON.parse(userStr[1]) : null;
      const isGuest = guestStr[1] ? JSON.parse(guestStr[1]) : false;

      set({ 
        user, 
        token: token[1], 
        isGuest, 
        isLoading: false 
      });
    } catch (error) {
      console.error('Failed to hydrate auth state:', error);
      set({ isLoading: false });
    }
  },
}));

// Auto-hydrate on app start
useAuthStore.getState().hydrate();