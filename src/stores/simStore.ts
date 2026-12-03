import { create } from 'zustand';
import { SharedValue, useSharedValue, withTiming, runOnJS } from 'react-native-reanimated';
import { CommentEvent, GiftEvent } from '../simulation/engine';

interface SimState {
  // Session info
  sessionId: string | null;
  configId: string | null;

  // Animated values (will be replaced with SharedValues in component)
  currentViewers: number;
  elapsedMs: number;
  peakViewers: number;
  totalComments: number;
  totalGifts: number;

  // Status
  status: 'idle' | 'running' | 'paused' | 'ended' | 'error';
  error: string | null;

  // Events for UI
  comments: CommentEvent[];
  gifts: GiftEvent[];

  // Settings
  soundEnabled: boolean;
  vibrationEnabled: boolean;

  // Actions
  startSession: (configId: string) => Promise<void>;
  pauseSession: () => void;
  resumeSession: () => void;
  endSession: () => Promise<void>;
  addComment: (comment: CommentEvent) => void;
  addGift: (gift: GiftEvent) => void;
  updateViewers: (count: number) => void;
  updateElapsed: (ms: number) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  sessionId: null,
  configId: null,
  currentViewers: 0,
  elapsedMs: 0,
  peakViewers: 0,
  totalComments: 0,
  totalGifts: 0,
  status: 'idle' as const,
  error: null,
  comments: [],
  gifts: [],
  soundEnabled: true,
  vibrationEnabled: true,
};

export const useSimStore = create<SimState>((set, get) => ({
  ...initialState,

  startSession: async (configId: string) => {
    const { sessionsRepo } = await import('../db');
    const session = await sessionsRepo.create({
      configId,
      startedAt: Date.now(),
      peakViewers: 0,
      totalComments: 0,
      totalGifts: 0,
    });

    set({
      sessionId: session.id,
      configId,
      currentViewers: 0,
      elapsedMs: 0,
      peakViewers: 0,
      totalComments: 0,
      totalGifts: 0,
      status: 'running',
      error: null,
      comments: [],
      gifts: [],
    });
  },

  pauseSession: () => {
    set({ status: 'paused' });
  },

  resumeSession: () => {
    set({ status: 'running' });
  },

  endSession: async () => {
    const { sessionId, peakViewers, totalComments, totalGifts, comments, gifts } = get();
    if (sessionId) {
      const { sessionsRepo, commentsRepo, giftsRepo } = await import('../db');
      await sessionsRepo.end(sessionId, {
        endedAt: Date.now(),
        peakViewers,
        totalComments,
        totalGifts,
      });

      // Batch save comments and gifts
      if (comments.length > 0) {
        await commentsRepo.batchInsert(comments.map(c => ({
          sessionId,
          timestampMs: c.timestampMs,
          authorName: c.authorName,
          text: c.text,
          type: c.type,
          platformStyle: 'ig',
        })));
      }

      if (gifts.length > 0) {
        await giftsRepo.batchInsert(gifts.map(g => ({
          sessionId,
          timestampMs: g.timestampMs,
          giftTypeId: g.giftTypeId,
          value: g.value,
          animationVariant: g.animationVariant,
        })));
      }
    }

    set({ status: 'ended' });
  },

  addComment: (comment) => {
    set(state => ({
      comments: [...state.comments, comment],
      totalComments: state.totalComments + 1,
    }));
  },

  addGift: (gift) => {
    set(state => ({
      gifts: [...state.gifts, gift],
      totalGifts: state.totalGifts + 1,
    }));
  },

  updateViewers: (count) => {
    set(state => ({
      currentViewers: count,
      peakViewers: Math.max(state.peakViewers, count),
    }));
  },

  updateElapsed: (ms) => {
    set({ elapsedMs: ms });
  },

  setError: (error) => {
    set({ error, status: error ? 'error' : 'running' });
  },

  reset: () => set(initialState),
}));

// Hook to get shared values for Reanimated
export function useSimSharedValues() {
  const currentViewers = useSharedValue<number>(0);
  const elapsedMs = useSharedValue<number>(0);
  const isRunning = useSharedValue<boolean>(false);
  const isPaused = useSharedValue<boolean>(false);
  const peakViewers = useSharedValue<number>(0);
  const totalComments = useSharedValue<number>(0);
  const totalGifts = useSharedValue<number>(0);

  return {
    currentViewers,
    elapsedMs,
    isRunning,
    isPaused,
    peakViewers,
    totalComments,
    totalGifts,
  };
}