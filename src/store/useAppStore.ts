import { create } from 'zustand';
import type { LiffProfile, LiffContext } from '../lib/liff';

interface AppState {
  // User state
  user: LiffProfile | null;
  context: LiffContext | null;
  isInClient: boolean;
  
  // Trip state
  currentTripId: string | null;
  
  // Actions
  setUser: (user: LiffProfile | null) => void;
  setContext: (context: LiffContext | null) => void;
  setIsInClient: (isInClient: boolean) => void;
  setCurrentTripId: (tripId: string | null) => void;
  
  // Reset
  reset: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Initial state
  user: null,
  context: null,
  isInClient: false,
  currentTripId: null,
  
  // Actions
  setUser: (user) => set({ user }),
  setContext: (context) => set({ context }),
  setIsInClient: (isInClient) => set({ isInClient }),
  setCurrentTripId: (tripId) => set({ currentTripId: tripId }),
  
  // Reset
  reset: () => set({
    user: null,
    context: null,
    isInClient: false,
    currentTripId: null,
  }),
}));
