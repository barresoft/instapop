import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import * as schema from './schema';

import { eq, desc } from 'drizzle-orm';

// SQLite database connection
const sqlite = openDatabaseSync('streamlab.db');
export const db = drizzle(sqlite, { schema });

// Initialize database with schema and seed data
export async function initDatabase() {
  // Create tables
  await sqlite.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    -- Platforms
    CREATE TABLE IF NOT EXISTS platforms (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      display_name TEXT NOT NULL,
      ui_theme_json TEXT NOT NULL,
      gift_types_json TEXT NOT NULL,
      comment_style_json TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    -- Stream configs
    CREATE TABLE IF NOT EXISTS stream_configs (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      platform_id TEXT NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
      viewers_start INTEGER NOT NULL DEFAULT 0,
      growth_profile TEXT NOT NULL DEFAULT 'medium' CHECK (growth_profile IN ('slow','medium','fast','viral')),
      comments_per_min INTEGER NOT NULL DEFAULT 30,
      gifts_enabled INTEGER NOT NULL DEFAULT 1,
      ai_comments_enabled INTEGER NOT NULL DEFAULT 1,
      ai_personality TEXT NOT NULL DEFAULT 'mixed' CHECK (ai_personality IN ('hype','supportive','mixed')),
      sound_on INTEGER NOT NULL DEFAULT 1,
      vibration_on INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000),
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );
    CREATE INDEX IF NOT EXISTS idx_stream_configs_platform ON stream_configs(platform_id);

    -- Presets
    CREATE TABLE IF NOT EXISTS presets (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      name TEXT NOT NULL,
      stream_config_id TEXT NOT NULL REFERENCES stream_configs(id) ON DELETE CASCADE,
      is_default INTEGER NOT NULL DEFAULT 0,
      last_used_at INTEGER,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );
    CREATE INDEX IF NOT EXISTS idx_presets_config ON presets(stream_config_id);
    CREATE INDEX IF NOT EXISTS idx_presets_default ON presets(is_default) WHERE is_default = 1;

    -- Simulation sessions
    CREATE TABLE IF NOT EXISTS simulation_sessions (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      config_id TEXT NOT NULL REFERENCES stream_configs(id) ON DELETE CASCADE,
      started_at INTEGER NOT NULL,
      ended_at INTEGER,
      peak_viewers INTEGER NOT NULL DEFAULT 0,
      total_comments INTEGER NOT NULL DEFAULT 0,
      total_gifts INTEGER NOT NULL DEFAULT 0,
      screenshot_path TEXT,
      video_path TEXT,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_config ON simulation_sessions(config_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_started ON simulation_sessions(started_at DESC);

    -- Fake comments
    CREATE TABLE IF NOT EXISTS fake_comments (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      session_id TEXT NOT NULL REFERENCES simulation_sessions(id) ON DELETE CASCADE,
      timestamp_ms INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      text TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'normal' CHECK (type IN ('normal','gift','question','join')),
      platform_style TEXT NOT NULL DEFAULT 'ig',
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );
    CREATE INDEX IF NOT EXISTS idx_comments_session_time ON fake_comments(session_id, timestamp_ms);

    -- Fake gifts
    CREATE TABLE IF NOT EXISTS fake_gifts (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      session_id TEXT NOT NULL REFERENCES simulation_sessions(id) ON DELETE CASCADE,
      timestamp_ms INTEGER NOT NULL,
      gift_type_id TEXT NOT NULL,
      value INTEGER NOT NULL,
      animation_variant TEXT,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );
    CREATE INDEX IF NOT EXISTS idx_gifts_session_time ON fake_gifts(session_id, timestamp_ms);

    -- App settings
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s','now') * 1000)
    );
  `);

  // Seed Instagram platform if not exists
  const existingPlatform = await sqlite.getFirstAsync<{ id: string }>(
    'SELECT id FROM platforms WHERE id = ?', ['ig']
  );

  if (!existingPlatform) {
    await seedInstagramPlatform();
  }

  // Seed default settings
  await seedDefaultSettings();
}

async function seedInstagramPlatform() {
  const uiTheme = {
    primary: '#E1306C',
    secondary: '#F77737',
    background: '#FFFFFF',
    surface: '#FAFAFA',
    textPrimary: '#000000',
    textSecondary: '#8E8E8E',
    border: '#DBDBDB',
    liveBadge: '#FF0000',
    verifiedBadge: '#0095F6',
    gradient: ['#F58529', '#DD2A7B', '#8134AF', '#515BD4'],
  };

  const giftTypes = [
    { id: 'heart', name: 'Corazón', emoji: '❤️', animation: 'burst', value: 1 },
    { id: 'fire', name: 'Fuego', emoji: '🔥', animation: 'float', value: 5 },
    { id: 'star', name: 'Estrella', emoji: '⭐', animation: 'rain', value: 10 },
    { id: 'crown', name: 'Corona', emoji: '👑', animation: 'burst', value: 50 },
    { id: 'diamond', name: 'Diamante', emoji: '💎', animation: 'float', value: 100 },
  ];

  const commentStyle = {
    bubbleColor: '#FFFFFF',
    textColor: '#000000',
    authorColor: '#000000',
    timestampColor: '#8E8E8E',
    avatarBorder: '#DBDBDB',
    badgeColor: '#0095F6',
  };

  await db.insert(schema.platforms).values({
    id: 'ig',
    name: 'instagram',
    displayName: 'Instagram',
    uiThemeJson: JSON.stringify(uiTheme),
    giftTypesJson: JSON.stringify(giftTypes),
    commentStyleJson: JSON.stringify(commentStyle),
    sortOrder: 0,
    isActive: true,
  });
}

async function seedDefaultSettings() {
  const defaults = [
    { key: 'theme', value: 'system' },
    { key: 'language', value: 'es' },
    { key: 'defaultPlatform', value: 'ig' },
    { key: 'autoSave', value: 'true' },
    { key: 'analyticsOptOut', value: 'true' },
    { key: 'hapticsEnabled', value: 'true' },
    { key: 'soundEnabled', value: 'true' },
  ];

  for (const setting of defaults) {
    const existing = await sqlite.getFirstAsync<{ key: string }>(
      'SELECT key FROM app_settings WHERE key = ?', [setting.key]
    );
    if (!existing) {
      await sqlite.runAsync(
        'INSERT INTO app_settings (key, value) VALUES (?, ?)',
        [setting.key, setting.value]
      );
    }
  }
}

// Repository functions
export const platformsRepo = {
  getAll: () => db.select().from(schema.platforms).where(eq(schema.platforms.isActive, true)).orderBy(schema.platforms.sortOrder),
  getById: (id: string) => db.select().from(schema.platforms).where(eq(schema.platforms.id, id)).get(),
  getActive: () => db.select().from(schema.platforms).where(eq(schema.platforms.isActive, true)).orderBy(schema.platforms.sortOrder),
};

export const configsRepo = {
  create: (data: schema.NewStreamConfig) => db.insert(schema.streamConfigs).values(data).returning().get(),
  update: (id: string, data: Partial<schema.NewStreamConfig>) =>
    db.update(schema.streamConfigs).set({ ...data, updatedAt: Date.now() }).where(eq(schema.streamConfigs.id, id)).returning().get(),
  getByPlatform: (platformId: string) => db.select().from(schema.streamConfigs).where(eq(schema.streamConfigs.platformId, platformId)).orderBy(desc(schema.streamConfigs.updatedAt)),
  getById: (id: string) => db.select().from(schema.streamConfigs).where(eq(schema.streamConfigs.id, id)).get(),
  delete: (id: string) => db.delete(schema.streamConfigs).where(eq(schema.streamConfigs.id, id)),
};

export const presetsRepo = {
  create: (data: schema.NewPreset) => db.insert(schema.presets).values(data).returning().get(),
  update: (id: string, data: Partial<schema.NewPreset>) => db.update(schema.presets).set(data).where(eq(schema.presets.id, id)).returning().get(),
  delete: (id: string) => db.delete(schema.presets).where(eq(schema.presets.id, id)),
  getAll: () => db.select().from(schema.presets).orderBy(desc(schema.presets.lastUsedAt)),
  getDefault: () => db.select().from(schema.presets).where(eq(schema.presets.isDefault, true)).get(),
  setDefault: async (id: string) => {
    await db.update(schema.presets).set({ isDefault: false }).where(eq(schema.presets.isDefault, true));
    return db.update(schema.presets).set({ isDefault: true, lastUsedAt: Date.now() }).where(eq(schema.presets.id, id)).returning().get();
  },
};

export const sessionsRepo = {
  create: (data: schema.NewSimulationSession) => db.insert(schema.simulationSessions).values(data).returning().get(),
  end: (id: string, data: { endedAt: number; peakViewers: number; totalComments: number; totalGifts: number; screenshotPath?: string; videoPath?: string }) =>
    db.update(schema.simulationSessions).set(data).where(eq(schema.simulationSessions.id, id)).returning().get(),
  getRecent: (limit = 20) => db.select().from(schema.simulationSessions).orderBy(desc(schema.simulationSessions.startedAt)).limit(limit),
  getById: (id: string) => db.select().from(schema.simulationSessions).where(eq(schema.simulationSessions.id, id)).get(),
};

export const commentsRepo = {
  batchInsert: (comments: schema.NewFakeComment[]) => {
    if (comments.length === 0) return [];
    return db.insert(schema.fakeComments).values(comments).returning();
  },
  getBySession: (sessionId: string) => db.select().from(schema.fakeComments).where(eq(schema.fakeComments.sessionId, sessionId)).orderBy(schema.fakeComments.timestampMs),
};

export const giftsRepo = {
  batchInsert: (gifts: schema.NewFakeGift[]) => {
    if (gifts.length === 0) return [];
    return db.insert(schema.fakeGifts).values(gifts).returning();
  },
  getBySession: (sessionId: string) => db.select().from(schema.fakeGifts).where(eq(schema.fakeGifts.sessionId, sessionId)).orderBy(schema.fakeGifts.timestampMs),
};

export const settingsRepo = {
  get: (key: string) => db.select().from(schema.appSettings).where(eq(schema.appSettings.key, key)).get(),
  set: (key: string, value: string) => db.insert(schema.appSettings).values({ key, value, updatedAt: Date.now() }).onConflictDoUpdate({ target: schema.appSettings.key, set: { value, updatedAt: Date.now() } }).returning().get(),
  getAll: () => db.select().from(schema.appSettings),
};