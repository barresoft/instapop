'use client';

import React from 'react';
import { View, Text, StyleSheet, Easing, Switch, TouchableOpacity } from 'react-native';
import Slider from '@react-native-community/slider';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolate,
  runOnJS,
  useAnimatedReaction,
} from 'react-native-reanimated';
import { useSimStore, useSimSharedValues } from '../stores';

// Live Viewer Counter - Animated number
export const LiveViewerCounter: React.FC<{
  viewers: number;
  style?: any;
}> = ({ viewers, style }) => {
  const animatedViewers = useSharedValue<number>(viewers);

  useAnimatedReaction(
    () => viewers,
    (next) => {
      animatedViewers.value = withTiming(next, { duration: 800, easing: Easing.out(Easing.cubic) });
    },
    []
  );

  const animatedStyle = useAnimatedStyle(() => {
    const value = animatedViewers.value;
    return {
      opacity: value > 0 ? 1 : 0,
    };
  });

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  // Use the animated value directly in a style object
  const textStyle = {
    fontSize: 28,
    fontWeight: '700' as const,
    color: '#000',
    fontFamily: 'System',
  };

  return (
    <View style={[styles.counterContainer, style]}>
      <Text style={textStyle}>
        {formatNumber(Math.floor(animatedViewers.value))}
      </Text>
      <Text style={styles.counterLabel}>espectadores</Text>
    </View>
  );
};

// Gift Animation Component
interface GiftAnimationProps {
  gift: {
    id: string;
    giftTypeId: string;
    animationVariant: string;
    value: number;
  } | null;
  onComplete: () => void;
}

// Instagram gift types with emojis
const IG_GIFT_TYPES: Record<string, { emoji: string; variants: string[] }> = {
  heart: { emoji: '❤️', variants: ['burst', 'float'] },
  fire: { emoji: '🔥', variants: ['float', 'burst'] },
  star: { emoji: '⭐', variants: ['rain', 'burst'] },
  crown: { emoji: '👑', variants: ['burst', 'float'] },
  diamond: { emoji: '💎', variants: ['float', 'burst'] },
};

export const GiftAnimation: React.FC<GiftAnimationProps> = ({ gift, onComplete }) => {
  if (!gift) return null;

  const progress = useSharedValue(0);
  const opacity = useSharedValue(1);
  const scale = useSharedValue(0.5);
  const translateY = useSharedValue(0);
  const rotation = useSharedValue(0);

  React.useEffect(() => {
    progress.value = withTiming(1, { duration: 2000 }, () => {
      runOnJS(onComplete)();
    });

    // Reset for next animation
    opacity.value = 1;
    scale.value = 0.5;
    translateY.value = 0;
    rotation.value = 0;
  }, [gift?.id]);

  const animatedStyle = useAnimatedStyle(() => {
    let currentScale = scale.value;
    let currentTranslateY = translateY.value;
    let currentRotation = rotation.value;
    let currentOpacity = opacity.value;

    if (gift.animationVariant === 'burst') {
      currentScale = interpolate(progress.value, [0, 0.3, 1], [0.5, 1.2, 0.8]);
      currentOpacity = interpolate(progress.value, [0, 0.7, 1], [0, 1, 0]);
      currentTranslateY = interpolate(progress.value, [0, 1], [0, -100]);
    } else if (gift.animationVariant === 'float') {
      currentScale = interpolate(progress.value, [0, 0.5, 1], [0.3, 1, 1]);
      currentTranslateY = interpolate(progress.value, [0, 1], [50, -200]);
      currentOpacity = interpolate(progress.value, [0, 0.8, 1], [0, 1, 0]);
      currentRotation = interpolate(progress.value, [0, 1], [0, 360]);
    } else if (gift.animationVariant === 'rain') {
      currentScale = interpolate(progress.value, [0, 1], [0.5, 1]);
      currentTranslateY = interpolate(progress.value, [0, 1], [-100, 300]);
      currentOpacity = interpolate(progress.value, [0, 0.5, 1], [0, 1, 0]);
      currentRotation = interpolate(progress.value, [0, 1], [-30, 30]);
    }

    return {
      transform: [
        { scale: currentScale },
        { translateY: currentTranslateY },
        { rotate: `${currentRotation}deg` },
      ],
      opacity: currentOpacity,
    };
  });

  const giftType = IG_GIFT_TYPES[gift.giftTypeId] || IG_GIFT_TYPES.heart;

  return (
    <View style={styles.giftContainer} pointerEvents="none">
      <View style={animatedStyle as any}>
        <Text style={styles.giftEmoji}>{giftType.emoji}</Text>
        {gift.value > 1 && (
          <Text style={styles.giftValue}>+{gift.value}</Text>
        )}
      </View>
    </View>
  );
};

// Comment Feed - Scrolling list of comments
interface CommentFeedProps {
  comments: Array<{
    id: string;
    authorName: string;
    text: string;
    type: 'normal' | 'gift' | 'question' | 'join';
    timestampMs: number;
  }>;
  maxVisible?: number;
}

export const CommentFeed: React.FC<CommentFeedProps> = ({
  comments,
  maxVisible = 50
}) => {
  const visibleComments = comments.slice(-maxVisible);

  return (
    <View style={styles.commentFeed} pointerEvents="none">
      {visibleComments.map((comment) => (
        <CommentBubble key={comment.id} comment={comment} />
      ))}
    </View>
  );
};

const CommentBubble: React.FC<{
  comment: {
    id: string;
    authorName: string;
    text: string;
    type: 'normal' | 'gift' | 'question' | 'join';
    timestampMs: number;
  }
}> = ({ comment }) => {
  const isJoin = comment.type === 'join';
  const isQuestion = comment.type === 'question';
  const isGift = comment.type === 'gift';

  return (
    <View style={[
      styles.commentRow,
      isJoin && styles.commentJoin,
      isQuestion && styles.commentQuestion,
      isGift && styles.commentGift,
    ]}>
      <View style={styles.avatar} />
      <View style={styles.commentBubble}>
        <Text style={styles.authorName} numberOfLines={1}>{comment.authorName}</Text>
        <Text style={styles.commentText}>{comment.text}</Text>
      </View>
    </View>
  );
};

// Platform Top Bar (Instagram style)
export const PlatformTopBar: React.FC<{
  title: string;
  viewerCount: number;
  isLive: boolean;
  onEnd: () => void;
  onPause: () => void;
  isPaused: boolean;
}> = ({ title, viewerCount, isLive, onEnd, onPause, isPaused }) => {
  return (
    <View style={styles.topBar}>
      <View style={styles.topBarLeft}>
        <View style={styles.avatarSmall} />
        <View style={styles.titleContainer}>
          <Text style={styles.titleText}>{title}</Text>
          <Text style={styles.subtitleText}>
            {isLive ? 'En vivo' : 'Finalizado'} · {viewerCount.toLocaleString()} espectadores
          </Text>
        </View>
      </View>
      <View style={styles.topBarRight}>
        <View style={[
          styles.liveBadge,
          isLive && !isPaused && styles.liveActive,
          isPaused && styles.livePaused,
        ]}>
          <View style={[
            styles.liveDot,
            isLive && !isPaused && styles.liveDotActive,
          ]} />
          <Text style={styles.liveText}>
            {isPaused ? 'Pausado' : isLive ? 'EN VIVO' : 'FINALIZADO'}
          </Text>
        </View>
        <View style={styles.viewerBadge}>
          <Text style={styles.viewerIcon}>👁</Text>
          <Text style={styles.viewerCount}>{viewerCount.toLocaleString()}</Text>
        </View>
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.pauseButton}
            onPress={onPause}
            disabled={!isLive || isPaused}
            activeOpacity={0.7}
          >
            <Text style={styles.buttonText}>{isPaused ? '▶' : '⏸'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.endButton}
            onPress={onEnd}
            disabled={!isLive}
            activeOpacity={0.7}
          >
            <Text style={styles.buttonText}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

// Fake Chat Input (visual only)
export const FakeChatInput: React.FC = () => {
  return (
    <View style={styles.chatInputContainer}>
      <View style={styles.chatInput}>
        <Text style={styles.chatPlaceholder}>Añade un comentario...</Text>
        <Text style={styles.chatSend}>Enviar</Text>
      </View>
    </View>
  );
};

// Config Slider Component
export const ConfigSlider: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
  disabled?: boolean;
}> = ({ label, value, min, max, step, onChange, format, disabled }) => {
  return (
    <View style={styles.sliderContainer}>
      <View style={styles.sliderHeader}>
        <Text style={[styles.sliderLabel, disabled && styles.sliderLabelDisabled]}>{label}</Text>
        <Text style={[styles.sliderValue, disabled && styles.sliderValueDisabled]}>
          {format ? format(value) : value.toLocaleString()}
        </Text>
      </View>
      <View style={styles.sliderTrack}>
        <Slider
          style={styles.slider}
          minimumValue={min}
          maximumValue={max}
          step={step}
          value={value}
          onValueChange={onChange}
          disabled={disabled}
          minimumTrackTintColor="#E1306C"
          maximumTrackTintColor="#DBDBDB"
          thumbTintColor="#E1306C"
        />
      </View>
    </View>
  );
};

// Toggle Switch Component
export const ToggleSwitch: React.FC<{
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  description?: string;
}> = ({ label, value, onChange, disabled, description }) => {
  return (
    <View style={styles.toggleContainer}>
      <View style={styles.toggleLeft}>
        <Text style={[styles.toggleLabel, disabled && styles.toggleLabelDisabled]}>{label}</Text>
        {description && <Text style={styles.toggleDescription}>{description}</Text>}
      </View>
      <Switch
        style={styles.toggle}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        thumbColor={value ? '#E1306C' : '#DBDBDB'}
        trackColor={{ false: '#DBDBDB', true: '#E1306C' }}
      />
    </View>
  );
};

// Platform Card for Home Screen
export const PlatformCard: React.FC<{
  name: string;
  displayName: string;
  gradient: string[];
  onPress: () => void;
  disabled?: boolean;
}> = ({ name, displayName, gradient, onPress, disabled }) => {
  return (
    <TouchableOpacity
      style={[
        styles.platformCard,
        disabled && styles.platformCardDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
    >
      <View style={styles.platformCardGradient}>
        <View style={styles.platformCardContent}>
          <Text style={styles.platformCardName}>{displayName}</Text>
          <Text style={styles.platformCardSubtitle}>Simular directo</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// Preset Card
export const PresetCard: React.FC<{
  id: string;
  name: string;
  config: {
    viewersStart: number;
    growthProfile: string;
    commentsPerMin: number;
    giftsEnabled: boolean;
    aiCommentsEnabled: boolean;
  };
  isDefault: boolean;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
}> = ({ id, name, config, isDefault, onPress, onEdit, onDelete }) => {
  const growthLabels: Record<string, string> = {
    slow: 'Lento',
    medium: 'Medio',
    fast: 'Rápido',
    viral: 'Viral',
  };

  return (
    <View style={styles.presetCard}>
      <TouchableOpacity
        style={styles.presetCardMain}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <View style={styles.presetCardHeader}>
          <Text style={styles.presetCardName}>{name}</Text>
          {isDefault && <Text style={styles.presetCardDefault}>Predeterminado</Text>}
        </View>
        <View style={styles.presetCardDetails}>
          <Text style={styles.presetCardDetail}>
            👁 {config.viewersStart.toLocaleString()} iniciales
          </Text>
          <Text style={styles.presetCardDetail}>
            📈 {growthLabels[config.growthProfile] || config.growthProfile}
          </Text>
          <Text style={styles.presetCardDetail}>
            💬 {config.commentsPerMin}/min
          </Text>
          <View style={styles.presetCardFlags}>
            {config.giftsEnabled && <Text style={styles.presetCardFlag}>🎁 Regalos</Text>}
            {config.aiCommentsEnabled && <Text style={styles.presetCardFlag}>🤖 IA</Text>}
          </View>
        </View>
      </TouchableOpacity>
      <View style={styles.presetCardActions}>
        <TouchableOpacity style={styles.presetActionButton} onPress={onEdit}>
          <Text style={styles.presetActionText}>Editar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.presetActionButton, styles.presetActionDelete]} onPress={onDelete}>
          <Text style={styles.presetActionText}>Eliminar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  // Counter
  counterContainer: {
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  counterText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    fontFamily: 'System',
  },
  counterLabel: {
    fontSize: 11,
    color: '#8E8E8E',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Gift Animation
  giftContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
    zIndex: 100,
  },
  giftEmoji: {
    fontSize: 48,
  },
  giftValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFD700',
    textShadowColor: '#000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },

  // Comment Feed
  commentFeed: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    maxWidth: '85%',
  },
  commentJoin: {
    opacity: 0.7,
  },
  commentQuestion: {
    backgroundColor: 'rgba(255, 255, 0, 0.1)',
    borderRadius: 8,
    padding: 4,
  },
  commentGift: {
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    borderRadius: 8,
    padding: 4,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#DBDBDB',
    marginRight: 8,
    marginTop: 2,
  },
  commentBubble: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#DBDBDB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  authorName: {
    fontWeight: '600',
    fontSize: 13,
    color: '#000',
    marginBottom: 2,
  },
  commentText: {
    fontSize: 13,
    color: '#000',
    lineHeight: 18,
  },

  // Top Bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#DBDBDB',
    height: 56,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarSmall: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#DBDBDB',
    marginRight: 10,
  },
  titleContainer: {
    flex: 1,
    minWidth: 0,
  },
  titleText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
  },
  subtitleText: {
    fontSize: 12,
    color: '#8E8E8E',
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DBDBDB',
  },
  liveActive: {
    borderColor: '#FF0000',
    backgroundColor: '#FFF0F0',
  },
  livePaused: {
    borderColor: '#F77737',
    backgroundColor: '#FFF8F0',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DBDBDB',
    marginRight: 5,
  },
  liveDotActive: {
    backgroundColor: '#FF0000',
  },
  liveText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8E8E8E',
  },
  viewerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DBDBDB',
  },
  viewerIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  viewerCount: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 6,
    marginLeft: 8,
  },
  pauseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#DBDBDB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  endButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#FF0000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 16,
  },

  // Chat Input
  chatInputContainer: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#DBDBDB',
  },
  chatInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#DBDBDB',
  },
  chatPlaceholder: {
    flex: 1,
    fontSize: 14,
    color: '#8E8E8E',
  },
  chatSend: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0095F6',
  },

  // Slider
  sliderContainer: {
    marginBottom: 20,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sliderLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#000',
  },
  sliderLabelDisabled: {
    color: '#8E8E8E',
  },
  sliderValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#E1306C',
  },
  sliderValueDisabled: {
    color: '#8E8E8E',
  },
  sliderTrack: {
    paddingHorizontal: 4,
  },
  slider: {
    width: '100%',
    height: 40,
  },

  // Toggle
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFEF',
  },
  toggleLeft: {
    flex: 1,
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#000',
  },
  toggleLabelDisabled: {
    color: '#8E8E8E',
  },
  toggleDescription: {
    fontSize: 12,
    color: '#8E8E8E',
    marginTop: 2,
  },
  toggle: {
    marginLeft: 12,
  },

  // Platform Card
  platformCard: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    marginBottom: 16,
  },
  platformCardDisabled: {
    opacity: 0.5,
  },
  platformCardGradient: {
    padding: 24,
    minHeight: 100,
    justifyContent: 'center',
  },
  platformCardContent: {
    alignItems: 'center',
  },
  platformCardName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  platformCardSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
    fontWeight: '500',
  },

  // Preset Card
  presetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DBDBDB',
    marginBottom: 12,
    overflow: 'hidden',
  },
  presetCardMain: {
    padding: 16,
  },
  presetCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  presetCardName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  presetCardDefault: {
    fontSize: 10,
    fontWeight: '600',
    color: '#0095F6',
    backgroundColor: '#E8F4FD',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    textTransform: 'uppercase',
  },
  presetCardDetails: {
    gap: 4,
  },
  presetCardDetail: {
    fontSize: 13,
    color: '#8E8E8E',
  },
  presetCardFlags: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  presetCardFlag: {
    fontSize: 11,
    fontWeight: '500',
    color: '#E1306C',
    backgroundColor: '#FDF0F4',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  presetCardActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#DBDBDB',
  },
  presetActionButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetActionDelete: {
    borderLeftWidth: 1,
    borderLeftColor: '#DBDBDB',
  },
  presetActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0095F6',
  },
});

export default {
  LiveViewerCounter,
  GiftAnimation,
  CommentFeed,
  PlatformTopBar,
  FakeChatInput,
  ConfigSlider,
  ToggleSwitch,
  PlatformCard,
  PresetCard,
};