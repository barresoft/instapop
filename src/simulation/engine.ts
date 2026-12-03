// Simulation Engine - Runs on UI thread via Reanimated worklets
// Instagram-only, Spanish comments, fully offline

import { SharedValue, withTiming, runOnUI, runOnJS } from 'react-native-reanimated';

export interface SimConfig {
  viewersStart: number;
  growthProfile: 'slow' | 'medium' | 'fast' | 'viral';
  commentsPerMin: number;
  giftsEnabled: boolean;
  aiCommentsEnabled: boolean;
  aiPersonality: 'hype' | 'supportive' | 'mixed';
}

export interface SimState {
  currentViewers: SharedValue<number>;
  elapsedMs: SharedValue<number>;
  isRunning: SharedValue<boolean>;
  isPaused: SharedValue<boolean>;
  peakViewers: SharedValue<number>;
  totalComments: SharedValue<number>;
  totalGifts: SharedValue<number>;
}

export interface CommentEvent {
  id: string;
  timestampMs: number;
  authorName: string;
  text: string;
  type: 'normal' | 'gift' | 'question' | 'join';
}

export interface GiftEvent {
  id: string;
  timestampMs: number;
  giftTypeId: string;
  value: number;
  animationVariant: string;
}

// Growth curves tuned to feel "real" for Instagram
const GROWTH_FACTORS = {
  slow:    { base: 1.0003, burstChance: 0.0005, burstMult: 1.3, maxViewers: 500 },
  medium:  { base: 1.0015, burstChance: 0.002,  burstMult: 2.0, maxViewers: 2000 },
  fast:    { base: 1.004,  burstChance: 0.005,  burstMult: 3.5, maxViewers: 10000 },
  viral:   { base: 1.012,  burstChance: 0.02,   burstMult: 6.0, maxViewers: 100000 },
};

// Spanish comment templates by personality
const COMMENT_TEMPLATES = {
  hype: [
    "¡QUÉ LOCURA! 🔥🔥🔥",
    "¡ESTO SE PONE BUENO! 🚀",
    "¡VIRAL SEGURO! 😱",
    "¡NO PUEDO CREERLO! 💀",
    "¡LEGENDARIO! 👑",
    "¡SE VA A ROMPER INTERNET! 💥",
    "¡MÁS VISTO QUE EL SUPERBOWL! 📺",
    "¡HISTÓRICO! 📜",
  ],
  supportive: [
    "¡Qué lindo! ❤️",
    "Me encanta tu contenido 💜",
    "Sigue así, lo haces genial ✨",
    "Gracias por esto 🙏",
    "Inspirador total 🌟",
    "Nuevo seguidor por aquí 👋",
    "Calidad pura 💯",
    "Se nota el esfuerzo 💪",
    "Qué buena vibra ✌️",
    "Gracias por compartir 💝",
  ],
  mixed: [
    "¡Qué lindo! ❤️",
    "¡QUÉ LOCURA! 🔥",
    "Me encanta 💜",
    "¡ESTO SE PONE BUENO! 🚀",
    "Sigue así ✨",
    "¡VIRAL SEGURO! 😱",
    "Gracias por esto 🙏",
    "¡NO PUEDO CREERLO! 💀",
    "Inspirador 🌟",
    "¡LEGENDARIO! 👑",
    "Nuevo seguidor 👋",
    "¡SE VA A ROMPER! 💥",
    "Calidad pura 💯",
    "¡HISTÓRICO! 📜",
    "Se nota el esfuerzo 💪",
    "¡MÁS VISTO QUE NADA! 📺",
    "Qué buena vibra ✌️",
    "¡INCREÍBLE! 🤯",
    "Gracias por compartir 💝",
    "¡ÉPICO! ⚡",
  ],
  questions: [
    "¿Cómo lo haces? 🤔",
    "¿Cuál es tu secreto? ✨",
    "¿Tienes trucos? 🤫",
    "¿Cuánto tiempo llevas? ⏰",
    "¿Equipo o solo? 🎥",
    "¿Recomiendas algo para empezar? 🔰",
    "¿Cuál fue tu primer viral? 📈",
    "¿Tienes rutina? 📅",
  ],
  joins: [
    "Acabo de llegar 👋",
    "¡A tiempo! ⏰",
    "Por fin en vivo 🙌",
    "¡No me lo pierdo! 👀",
    "Aquí estoy 🙋‍♀️",
    "Llegando tarde pero llego 🏃‍♂️",
  ],
};

// Spanish names for fake users
const SPANISH_NAMES = [
  'María', 'Carlos', 'Laura', 'Javier', 'Ana', 'Pablo', 'Sofía', 'Diego', 'Lucía', 'Alejandro',
  'Paula', 'Adrián', 'Claudia', 'Mario', 'Elena', 'Sergio', 'Carmen', 'Rubén', 'Natalia', 'Fernando',
  'Isabel', 'Daniel', 'Beatriz', 'David', 'Silvia', 'Jorge', 'Cristina', 'Francisco', 'Marta', 'Antonio',
  'Raquel', 'Miguel', 'Patricia', 'Juan', 'Teresa', 'José', 'Ángela', 'Luis', 'Rosa', 'Manuel',
  'Eva', 'Álvaro', 'Monica', 'Óscar', 'Pilar', 'Gonzalo', 'Irene', 'Ricardo', 'Concha', 'Vicente',
  'Lola', 'Roberto', 'Mercedes', 'Jaime', 'Dolores', 'Pedro', 'Gloria', 'Andrés', 'Aurora', 'Rafael',
];

const SPANISH_SURNAMES = [
  'García', 'Rodríguez', 'González', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Pérez', 'Gómez', 'Martín',
  'Jiménez', 'Ruiz', 'Hernández', 'Díaz', 'Moreno', 'Álvarez', 'Muñoz', 'Romero', 'Alonso', 'Gutiérrez',
  'Navarro', 'Torres', 'Domínguez', 'Vázquez', 'Ramos', 'Gil', 'Ramírez', 'Serrano', 'Blanco', 'Suárez',
  'Molina', 'Ortega', 'Delgado', 'Castro', 'Ortiz', 'Rubio', 'Marín', 'Sanz', 'Nuñez', 'Iglesias',
];

// Instagram gift types
const IG_GIFTS = [
  { id: 'heart', emoji: '❤️', animation: 'burst', value: 1, variants: ['burst', 'float'] },
  { id: 'fire', emoji: '🔥', animation: 'float', value: 5, variants: ['float', 'burst'] },
  { id: 'star', emoji: '⭐', animation: 'rain', value: 10, variants: ['rain', 'burst'] },
  { id: 'crown', emoji: '👑', animation: 'burst', value: 50, variants: ['burst', 'float'] },
  { id: 'diamond', emoji: '💎', animation: 'float', value: 100, variants: ['float', 'burst'] },
];

function randomName(): string {
  const name = SPANISH_NAMES[Math.floor(Math.random() * SPANISH_NAMES.length)];
  const surname = SPANISH_SURNAMES[Math.floor(Math.random() * SPANISH_SURNAMES.length)];
  const suffix = Math.random() > 0.7 ? `_${Math.floor(Math.random() * 999)}` : '';
  return `${name}${surname}${suffix}`;
}

function randomComment(personality: 'hype' | 'supportive' | 'mixed', type: 'normal' | 'question' | 'join' = 'normal'): string {
  if (type === 'question') {
    return COMMENT_TEMPLATES.questions[Math.floor(Math.random() * COMMENT_TEMPLATES.questions.length)];
  }
  if (type === 'join') {
    return COMMENT_TEMPLATES.joins[Math.floor(Math.random() * COMMENT_TEMPLATES.joins.length)];
  }
  const templates = COMMENT_TEMPLATES[personality];
  return templates[Math.floor(Math.random() * templates.length)];
}

function randomGift() {
  return IG_GIFTS[Math.floor(Math.random() * IG_GIFTS.length)];
}

// Create simulation state
export function createSimState(): SimState {
  return {
    currentViewers: 0 as any, // Will be replaced with SharedValue
    elapsedMs: 0 as any,
    isRunning: false as any,
    isPaused: false as any,
    peakViewers: 0 as any,
    totalComments: 0 as any,
    totalGifts: 0 as any,
  };
}

// Initialize shared values (call from React component)
export function initSharedValues(state: SimState, initialViewers: number) {
  // These will be set by the component using useSharedValue
  return state;
}

// Viewer growth calculation (pure function, can run on UI thread)
export function calculateViewerGrowth(
  currentViewers: number,
  growthProfile: SimConfig['growthProfile'],
  elapsedMs: number
): number {
  const factors = GROWTH_FACTORS[growthProfile];
  let newViewers = currentViewers * factors.base;

  // Random burst
  if (Math.random() < factors.burstChance) {
    newViewers = currentViewers * factors.burstMult;
  }

  // Cap at max for profile
  newViewers = Math.min(newViewers, factors.maxViewers);

  // Minimum growth
  newViewers = Math.max(newViewers, currentViewers + Math.random() * 2);

  return Math.floor(newViewers);
}

// Generate comment event
export function generateComment(
  sessionId: string,
  timestampMs: number,
  personality: SimConfig['aiPersonality'],
  viewerCount: number
): CommentEvent {
  const rand = Math.random();
  let type: CommentEvent['type'] = 'normal';
  if (rand < 0.05) type = 'question';
  else if (rand < 0.08) type = 'join';

  return {
    id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    timestampMs,
    authorName: randomName(),
    text: randomComment(personality, type),
    type,
  };
}

// Generate gift event
export function generateGift(sessionId: string, timestampMs: number): GiftEvent {
  const gift = randomGift();
  const variant = gift.variants[Math.floor(Math.random() * gift.variants.length)];
  return {
    id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    timestampMs,
    giftTypeId: gift.id,
    value: gift.value,
    animationVariant: variant,
  };
}

// Main simulation loop (runs on UI thread via worklet)
export function createSimulationLoop(
  state: SimState,
  config: SimConfig,
  onComment: (comment: CommentEvent) => void,
  onGift: (gift: GiftEvent) => void,
  onTick: (viewers: number, elapsed: number) => void
) {
  let lastCommentTime = 0;
  let lastGiftTime = 0;
  let animationFrame: number;

  const commentInterval = 60000 / config.commentsPerMin; // ms between comments
  const giftInterval = config.giftsEnabled ? 15000 : Infinity; // ~1 gift per 15s

  function step(timestamp: number) {
    if (!state.isRunning.value || state.isPaused.value) {
      animationFrame = requestAnimationFrame(step);
      return;
    }

    const elapsed = timestamp - (state.elapsedMs.value || timestamp);
    state.elapsedMs.value = elapsed;

    // Update viewers
    const newViewers = calculateViewerGrowth(
      state.currentViewers.value,
      config.growthProfile,
      elapsed
    );
    state.currentViewers.value = newViewers;
    state.peakViewers.value = Math.max(state.peakViewers.value, newViewers);

    // Generate comments
    if (elapsed - lastCommentTime >= commentInterval) {
      const comment = generateComment('session', elapsed, config.aiPersonality, newViewers);
      onComment(comment);
      state.totalComments.value += 1;
      lastCommentTime = elapsed;
    }

    // Generate gifts
    if (config.giftsEnabled && elapsed - lastGiftTime >= giftInterval) {
      if (Math.random() < 0.3) { // 30% chance per interval
        const gift = generateGift('session', elapsed);
        onGift(gift);
        state.totalGifts.value += 1;
      }
      lastGiftTime = elapsed;
    }

    onTick(newViewers, elapsed);
    animationFrame = requestAnimationFrame(step);
  }

  function start() {
    state.isRunning.value = true;
    state.isPaused.value = false;
    state.elapsedMs.value = 0;
    lastCommentTime = 0;
    lastGiftTime = 0;
    animationFrame = requestAnimationFrame(step);
  }

  function pause() {
    state.isPaused.value = true;
  }

  function resume() {
    state.isPaused.value = false;
    lastCommentTime = state.elapsedMs.value - (60000 / config.commentsPerMin);
    lastGiftTime = state.elapsedMs.value - giftInterval;
  }

  function stop() {
    state.isRunning.value = false;
    state.isPaused.value = false;
    cancelAnimationFrame(animationFrame);
  }

  return { start, pause, resume, stop };
}

// Batch save to database (called from JS thread periodically)
export async function saveSessionBatch(
  sessionId: string,
  comments: CommentEvent[],
  gifts: GiftEvent[],
  peakViewers: number,
  totalComments: number,
  totalGifts: number
) {
  const { commentsRepo, giftsRepo, sessionsRepo } = await import('../db');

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

  await sessionsRepo.end(sessionId, {
    endedAt: Date.now(),
    peakViewers,
    totalComments,
    totalGifts,
  });
}