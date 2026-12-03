import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// Instagram platform (static seed)
export const platforms = sqliteTable('platforms', {
  id: text('id').primaryKey(), // 'ig'
  name: text('name').notNull(),
  displayName: text('display_name').notNull(),
  uiThemeJson: text('ui_theme_json').notNull(),
  giftTypesJson: text('gift_types_json').notNull(),
  commentStyleJson: text('comment_style_json').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
});

// User stream configurations
export const streamConfigs = sqliteTable('stream_configs', {
  id: text('id').primaryKey().default(sql`lower(hex(randomblob(16)))`),
  platformId: text('platform_id').notNull().references(() => platforms.id, { onDelete: 'cascade' }),
  viewersStart: integer('viewers_start').notNull().default(0),
  growthProfile: text('growth_profile', { enum: ['slow', 'medium', 'fast', 'viral'] }).notNull().default('medium'),
  commentsPerMin: integer('comments_per_min').notNull().default(30),
  giftsEnabled: integer('gifts_enabled', { mode: 'boolean' }).notNull().default(true),
  aiCommentsEnabled: integer('ai_comments_enabled', { mode: 'boolean' }).notNull().default(true),
  aiPersonality: text('ai_personality', { enum: ['hype', 'supportive', 'mixed'] }).notNull().default('mixed'),
  soundOn: integer('sound_on', { mode: 'boolean' }).notNull().default(true),
  vibrationOn: integer('vibration_on', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at').notNull().default(sql`(strftime('%s','now') * 1000)`),
  updatedAt: integer('updated_at').notNull().default(sql`(strftime('%s','now') * 1000)`),
});

// Saved presets
export const presets = sqliteTable('presets', {
  id: text('id').primaryKey().default(sql`lower(hex(randomblob(16)))`),
  name: text('name').notNull(),
  streamConfigId: text('stream_config_id').notNull().references(() => streamConfigs.id, { onDelete: 'cascade' }),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
  lastUsedAt: integer('last_used_at'),
  createdAt: integer('created_at').notNull().default(sql`(strftime('%s','now') * 1000)`),
});

// Simulation sessions history
export const simulationSessions = sqliteTable('simulation_sessions', {
  id: text('id').primaryKey().default(sql`lower(hex(randomblob(16)))`),
  configId: text('config_id').notNull().references(() => streamConfigs.id, { onDelete: 'cascade' }),
  startedAt: integer('started_at').notNull(),
  endedAt: integer('ended_at'),
  peakViewers: integer('peak_viewers').notNull().default(0),
  totalComments: integer('total_comments').notNull().default(0),
  totalGifts: integer('total_gifts').notNull().default(0),
  screenshotPath: text('screenshot_path'),
  videoPath: text('video_path'),
  createdAt: integer('created_at').notNull().default(sql`(strftime('%s','now') * 1000)`),
});

// Fake comments generated during sessions
export const fakeComments = sqliteTable('fake_comments', {
  id: text('id').primaryKey().default(sql`lower(hex(randomblob(16)))`),
  sessionId: text('session_id').notNull().references(() => simulationSessions.id, { onDelete: 'cascade' }),
  timestampMs: integer('timestamp_ms').notNull(),
  authorName: text('author_name').notNull(),
  text: text('text').notNull(),
  type: text('type', { enum: ['normal', 'gift', 'question', 'join'] }).notNull().default('normal'),
  platformStyle: text('platform_style').notNull().default('ig'),
  createdAt: integer('created_at').notNull().default(sql`(strftime('%s','now') * 1000)`),
});

// Fake gifts generated during sessions
export const fakeGifts = sqliteTable('fake_gifts', {
  id: text('id').primaryKey().default(sql`lower(hex(randomblob(16)))`),
  sessionId: text('session_id').notNull().references(() => simulationSessions.id, { onDelete: 'cascade' }),
  timestampMs: integer('timestamp_ms').notNull(),
  giftTypeId: text('gift_type_id').notNull(),
  value: integer('value').notNull(),
  animationVariant: text('animation_variant'),
  createdAt: integer('created_at').notNull().default(sql`(strftime('%s','now') * 1000)`),
});

// App settings (singleton key-value)
export const appSettings = sqliteTable('app_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: integer('updated_at').notNull().default(sql`(strftime('%s','now') * 1000)`),
});

// Types for TypeScript
export type Platform = typeof platforms.$inferSelect;
export type NewPlatform = typeof platforms.$inferInsert;

export type StreamConfig = typeof streamConfigs.$inferSelect;
export type NewStreamConfig = typeof streamConfigs.$inferInsert;

export type Preset = typeof presets.$inferSelect;
export type NewPreset = typeof presets.$inferInsert;

export type SimulationSession = typeof simulationSessions.$inferSelect;
export type NewSimulationSession = typeof simulationSessions.$inferInsert;

export type FakeComment = typeof fakeComments.$inferSelect;
export type NewFakeComment = typeof fakeComments.$inferInsert;

export type FakeGift = typeof fakeGifts.$inferSelect;
export type NewFakeGift = typeof fakeGifts.$inferInsert;

export type AppSetting = typeof appSettings.$inferSelect;
export type NewAppSetting = typeof appSettings.$inferInsert;