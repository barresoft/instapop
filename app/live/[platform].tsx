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

interface LiveRouteParams {
  platform: string;
  configId: string;
}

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

  const playGiftSound = async () => {
    try {
      // Use system sound or generate a simple tone
      // For now, we'll skip actual sound to avoid needing audio files
      // In production, you'd load a sound file with Audio.Sound
    } catch (e) {
      // Ignore sound errors
    }
  };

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

  // Format elapsed time
  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Get current viewer count (from shared value or store)
  const displayViewers = Math.floor(currentViewers.value) || storeViewers;

  return (
    <View style={styles.container}>
      {/* Status Bar Area */}
      <View style={styles.statusBar} />

      {/* Top Bar */}
      <PlatformTopBar
        title="@streamlab_practice"
        viewerCount={displayViewers}
        isLive={status === 'running' || status === 'paused'}
        isPaused={status === 'paused'}
        onEnd={handleEnd}
        onPause={status === 'running' ? handlePause : handleResume}
      />

      {/* Live Viewer Counter - Floating */}
      <View style={styles.floatingCounter}>
        <LiveViewerCounter viewers={displayViewers} />
      </View>

      {/* Comment Feed */}
      <View style={styles.commentFeedContainer}>
        <CommentFeed comments={comments} />
      </View>

      {/* Gift Animation Overlay */}
      {currentGift && (
        <GiftAnimation
          gift={currentGift}
          onComplete={() => {}}
        />
      )}

      {/* Fake Chat Input */}
      <FakeChatInput />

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
  floatingCounter: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 80 : 70,
    left: 16,
    right: 16,
    zIndex: 50,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  commentFeedContainer: {
    flex: 1,
    marginTop: 56, // Top bar height
    paddingBottom: 120, // Space for chat input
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
    backgroundColor: '#E1306C',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#E1306C',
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