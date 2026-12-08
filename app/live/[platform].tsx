'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, Platform, BackHandler, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  Easing,
} from 'react-native-reanimated';
import {
  LiveViewerCounter,
  GiftAnimation,
  CommentFeed,
  PlatformTopBar,
  FakeChatInput,
} from '../../src/components/SimulationComponents';
import { useSimStore, useSimSharedValues } from '../../src/stores';
import { sessionsRepo, configsRepo } from '../../src/db';
import { calculateViewerGrowth, generateComment, generateGift, createSimulationLoop, CommentEvent, GiftEvent, SimConfig } from '../../src/simulation/engine';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import { useSettingsStore } from '../../src/stores';

// Platform-specific live screens
import { IGLiveScreen } from '../../src/platforms/ig/IGLiveScreen';
import { TTLiveScreen } from '../../src/platforms/tt/TTLiveScreen';
import { YTLiveScreen } from '../../src/platforms/yt/YTLiveScreen';
import { FBLiveScreen } from '../../src/platforms/fb/FBLiveScreen';
import { XLiveScreen } from '../../src/platforms/x/XLiveScreen';
import { RumbleLiveScreen } from '../../src/platforms/rumble/RumbleLiveScreen';

interface LiveRouteParams {
  platform: string;
  configId: string;
}

const PlatformScreens: Record<string, React.FC<any>> = {
  ig: IGLiveScreen,
  tt: TTLiveScreen,
  yt: YTLiveScreen,
  fb: FBLiveScreen,
  x: XLiveScreen,
  rumble: RumbleLiveScreen,
};

export default function LiveScreen() {
  const router = useRouter();
  const params = useLocalSearchParams() as unknown as LiveRouteParams;
  const platform = params?.platform || 'ig';
  const configId = params?.configId || '';

  const {
    sessionId,
    status,
    comments,
    gifts,
    currentViewers: storeViewers,
    elapsedMs: storeElapsed,
    peakViewers,
    totalComments,
    totalGifts,
    soundEnabled,
    vibrationEnabled,
    startSession,
    pauseSession,
    resumeSession,
    endSession,
    addComment,
    addGift,
    updateViewers,
    updateElapsed,
    setError,
    reset,
  } = useSimStore();

  const { hapticsEnabled } = useSettingsStore();

  // Shared values for Reanimated animations
  const sharedValues = useSimSharedValues();
  const {
    currentViewers,
    elapsedMs,
    isRunning,
    isPaused,
    peakViewers: sharedPeakViewers,
    totalComments: sharedTotalComments,
    totalGifts: sharedTotalGifts,
  } = sharedValues;

  // Animation state
  const [currentGift, setCurrentGift] = useState<GiftEvent | null>(null);
  const giftQueue = useRef<GiftEvent[]>([]);
  const isProcessingGift = useRef(false);
  const animationFrame = useRef<number | null>(null);
  const startTime = useRef<number>(0);
  const configRef = useRef<SimConfig | null>(null);
  const sessionIdRef = useRef<string>('');

  // Load config and start session
  useEffect(() => {
    let mounted = true;

    async function initSession() {
      try {
        const config = await configsRepo.getById(configId);
        if (!config || !mounted) return;

        configRef.current = {
          viewersStart: config.viewersStart,
          growthProfile: config.growthProfile,
          commentsPerMin: config.commentsPerMin,
          giftsEnabled: Boolean(config.giftsEnabled),
          aiCommentsEnabled: Boolean(config.aiCommentsEnabled),
          aiPersonality: config.aiPersonality,
          platform: platform as SimConfig['platform'],
        };

        currentViewers.value = config.viewersStart;
        sharedValues.currentViewers.value = config.viewersStart;
        sharedPeakViewers.value = config.viewersStart;

        await startSession(configId);
        sessionIdRef.current = sessionId || '';

        startTime.current = Date.now();
        isRunning.value = true;
        isPaused.value = false;
        sharedValues.isRunning.value = true;
        sharedValues.isPaused.value = false;

        // Start simulation loop
        startSimulationLoop();
      } catch (error) {
        console.error('Init session error:', error);
        if (mounted) setError('Error al iniciar la simulación');
      }
    }

    initSession();

    return () => {
      mounted = false;
      // The simulation loop's stop() method handles cleanup
      if ((window as any).__simLoop) {
        (window as any).__simLoop.stop();
      }
    };
  }, [configId]);

  // Handle back button on Android
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', handleBackPress);
    return () => subscription.remove();
  }, []);

  const handleBackPress = () => {
    if (status === 'running' || status === 'paused') {
      Alert.alert(
        '¿Finalizar simulación?',
        'Se guardará el progreso actual.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Finalizar', onPress: handleEnd },
        ]
      );
      return true;
    }
    return false;
  };

  // Start the simulation loop
  const startSimulationLoop = useCallback(() => {
    const config = configRef.current;
    if (!config) return;

    const loop = createSimulationLoop(
      {
        currentViewers: sharedValues.currentViewers,
        elapsedMs: sharedValues.elapsedMs,
        isRunning: sharedValues.isRunning,
        isPaused: sharedValues.isPaused,
        peakViewers: sharedValues.peakViewers,
        totalComments: sharedValues.totalComments,
        totalGifts: sharedValues.totalGifts,
      },
      config,
      // onComment
      (comment: CommentEvent) => {
        runOnJS(addComment)(comment);
      },
      // onGift
      (gift: GiftEvent) => {
        runOnJS(addGift)(gift);
        // Queue gift for animation
        runOnJS(queueGift)(gift);
      },
      // onTick
      (viewers: number, elapsed: number) => {
        runOnJS(updateViewers)(viewers);
        runOnJS(updateElapsed)(elapsed);
        // Check for viewer milestones
        runOnJS(checkMilestones)(viewers);
      }
    );

    loop.start();

    // Store reference to stop later
    (window as any).__simLoop = loop;
  }, [addComment, addGift, updateViewers, updateElapsed]);

  // Queue gift for sequential animation
  const queueGift = useCallback((gift: GiftEvent) => {
    giftQueue.current.push(gift);
    processGiftQueue();
  }, []);

  const processGiftQueue = useCallback(() => {
    if (isProcessingGift.current || giftQueue.current.length === 0) return;

    const gift = giftQueue.current.shift()!;
    isProcessingGift.current = true;
    setCurrentGift(gift);

    // Trigger haptics
    if (hapticsEnabled && vibrationEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    // Play sound
    if (soundEnabled) {
      playGiftSound().catch(() => {});
    }

    // Auto-clear after animation duration
    setTimeout(() => {
      setCurrentGift(null);
      isProcessingGift.current = false;
      processGiftQueue();
    }, 2000);
  }, [hapticsEnabled, vibrationEnabled, soundEnabled]);

  // Sound effects
  const soundRef = useRef<Audio.Sound | null>(null);
  const milestoneSoundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    // Preload sounds
    async function loadSounds() {
      try {
        // Gift sound - using a simple generated tone via base64 WAV
        // In production, use actual sound files from assets
        const { sound } = await Audio.Sound.createAsync(
          { uri: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT' },
          { shouldPlay: false, volume: 0.5 }
        );
        soundRef.current = sound;

        const { sound: milestoneSound } = await Audio.Sound.createAsync(
          { uri: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT' },
          { shouldPlay: false, volume: 0.7 }
        );
        milestoneSoundRef.current = milestoneSound;
      } catch (e) {
        // Sounds not critical, continue without
        console.log('Could not load sounds:', e);
      }
    }
    loadSounds();

    return () => {
      soundRef.current?.unloadAsync();
      milestoneSoundRef.current?.unloadAsync();
    };
  }, []);

  const playGiftSound = async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.replayAsync();
      }
    } catch (e) {
      // Ignore sound errors
    }
  };

  const playMilestoneSound = async () => {
    try {
      if (milestoneSoundRef.current) {
        await milestoneSoundRef.current.replayAsync();
      }
    } catch (e) {
      // Ignore sound errors
    }
  };

  // Track viewer milestones for sound/haptics
  const lastMilestone = useRef<number>(0);

  const checkMilestones = useCallback((viewers: number) => {
    const milestones = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];
    for (const milestone of milestones) {
      if (viewers >= milestone && lastMilestone.current < milestone) {
        lastMilestone.current = milestone;
        if (hapticsEnabled && vibrationEnabled) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        }
        if (soundEnabled) {
          playMilestoneSound();
        }
        break;
      }
    }
  }, [hapticsEnabled, vibrationEnabled, soundEnabled]);

  const handlePause = () => {
    if (status === 'running') {
      pauseSession();
      sharedValues.isPaused.value = true;
      isPaused.value = true;
      isRunning.value = false;
      sharedValues.isRunning.value = false;
      if ((window as any).__simLoop) {
        (window as any).__simLoop.pause();
      }
    }
  };

  const handleResume = () => {
    if (status === 'paused') {
      resumeSession();
      sharedValues.isPaused.value = false;
      isPaused.value = false;
      isRunning.value = true;
      sharedValues.isRunning.value = true;
      if ((window as any).__simLoop) {
        (window as any).__simLoop.resume();
      }
    }
  };

  const handleEnd = async () => {
    if ((window as any).__simLoop) {
      (window as any).__simLoop.stop();
    }
    isRunning.value = false;
    sharedValues.isRunning.value = false;

    await endSession();

    // Navigate to share/history screen
    router.push('/(tabs)/share');
  };

  // Sync shared values with store
  useAnimatedReaction(
    () => currentViewers.value,
    (value) => {
      sharedValues.currentViewers.value = value;
    },
    []
  );

  useAnimatedReaction(
    () => elapsedMs.value,
    (value) => {
      sharedValues.elapsedMs.value = value;
    },
    []
  );

  // Get current viewer count (from shared value or store)
  const displayViewers = Math.floor(currentViewers.value) || storeViewers;

  // Render platform-specific live screen
  const PlatformScreen = PlatformScreens[platform] || IGLiveScreen;

  return (
    <View style={styles.container}>
      {/* Status Bar Area */}
      <View style={styles.statusBar} />

      {/* Platform-specific live screen */}
      <PlatformScreen
        config={configRef.current || {
          viewersStart: 0,
          growthProfile: 'medium',
          commentsPerMin: 30,
          giftsEnabled: true,
          aiCommentsEnabled: true,
          aiPersonality: 'mixed',
          platform: platform as SimConfig['platform'],
        }}
        onEnd={handleEnd}
        onPause={status === 'running' ? handlePause : handleResume}
        isPaused={status === 'paused'}
        status={status}
      />

      {/* Gift Animation Overlay */}
      {currentGift && (
        <GiftAnimation
          gift={currentGift}
          onComplete={() => {}}
        />
      )}

      {/* Bottom Controls (when paused/ended) */}
      {(status === 'paused' || status === 'ended') && (
        <View style={styles.bottomControls}>
          {status === 'paused' && (
            <TouchableOpacity style={styles.resumeButton} onPress={handleResume}>
              <Text style={styles.resumeButtonText}>Continuar simulación</Text>
            </TouchableOpacity>
          )}
          {status === 'ended' && (
            <TouchableOpacity style={styles.resumeButton} onPress={() => router.push('/(tabs)/share')}>
              <Text style={styles.resumeButtonText}>Ver resultado</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  statusBar: {
    height: Platform.OS === 'android' ? 24 : 0,
    backgroundColor: '#FFFFFF',
  },
  bottomControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: 30,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderTopWidth: 1,
    borderTopColor: '#DBDBDB',
  },
  resumeButton: {
    backgroundColor: '#0D9488',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  resumeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
