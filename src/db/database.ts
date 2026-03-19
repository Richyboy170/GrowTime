import * as SQLite from 'expo-sqlite';
import type {
  TrackedApp,
  TreeState,
  TreeStage,
  GrowthRecord,
  UserProfile,
  Badge,
  BadgeType,
  TimerSession,
  InputSource,
  TreeSpecies,
} from '../types';

// ---------------------------------------------------------------------------
// ID generator
// ---------------------------------------------------------------------------
function generateId(): string {
  return Date.now().toString(36) + '_' + Math.random().toString(36).slice(2);
}

// ---------------------------------------------------------------------------
// Database singleton
// ---------------------------------------------------------------------------
let db: SQLite.SQLiteDatabase | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    db = await SQLite.openDatabaseAsync('growtime.db');
  }
  return db;
}

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------
export async function initDatabase(): Promise<void> {
  const database = await getDb();

  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS tracked_apps (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      icon_emoji TEXT NOT NULL,
      icon_color TEXT NOT NULL,
      tree_species TEXT NOT NULL,
      date_added TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS tree_states (
      id TEXT PRIMARY KEY,
      tracked_app_id TEXT NOT NULL REFERENCES tracked_apps(id),
      current_stage INTEGER NOT NULL DEFAULT 0,
      total_growth_points REAL NOT NULL DEFAULT 0,
      today_points REAL NOT NULL DEFAULT 0,
      last_watered TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS growth_records (
      id TEXT PRIMARY KEY,
      tracked_app_id TEXT NOT NULL REFERENCES tracked_apps(id),
      date TEXT NOT NULL,
      minutes_used REAL NOT NULL,
      points_earned REAL NOT NULL,
      source TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_profile (
      id TEXT PRIMARY KEY,
      forest_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      streak_count INTEGER NOT NULL DEFAULT 0,
      longest_streak INTEGER NOT NULL DEFAULT 0,
      total_trees INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS badges (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      date_earned TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS timer_sessions (
      id TEXT PRIMARY KEY,
      tracked_app_id TEXT NOT NULL REFERENCES tracked_apps(id),
      start_time TEXT NOT NULL,
      end_time TEXT,
      minutes REAL NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 0
    );
  `);
}

// ---------------------------------------------------------------------------
// TrackedApps CRUD
// ---------------------------------------------------------------------------
export async function addApp(app: Omit<TrackedApp, 'id'>): Promise<TrackedApp> {
  const database = await getDb();
  const id = generateId();
  await database.runAsync(
    `INSERT INTO tracked_apps (id, name, icon_emoji, icon_color, tree_species, date_added, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, app.name, app.iconEmoji, app.iconColor, app.treeSpecies, app.dateAdded, app.isActive ? 1 : 0]
  );
  return { id, ...app };
}

export async function removeApp(id: string): Promise<void> {
  const database = await getDb();
  await database.runAsync(`DELETE FROM tracked_apps WHERE id = ?`, [id]);
}

export async function getApps(): Promise<TrackedApp[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<{
    id: string;
    name: string;
    icon_emoji: string;
    icon_color: string;
    tree_species: string;
    date_added: string;
    is_active: number;
  }>(`SELECT * FROM tracked_apps`);
  return rows.map(mapRowToTrackedApp);
}

export async function getActiveApps(): Promise<TrackedApp[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<{
    id: string;
    name: string;
    icon_emoji: string;
    icon_color: string;
    tree_species: string;
    date_added: string;
    is_active: number;
  }>(`SELECT * FROM tracked_apps WHERE is_active = 1`);
  return rows.map(mapRowToTrackedApp);
}

export async function updateApp(id: string, updates: Partial<Omit<TrackedApp, 'id'>>): Promise<void> {
  const database = await getDb();
  const setClauses: string[] = [];
  const values: (string | number)[] = [];

  if (updates.name !== undefined) { setClauses.push('name = ?'); values.push(updates.name); }
  if (updates.iconEmoji !== undefined) { setClauses.push('icon_emoji = ?'); values.push(updates.iconEmoji); }
  if (updates.iconColor !== undefined) { setClauses.push('icon_color = ?'); values.push(updates.iconColor); }
  if (updates.treeSpecies !== undefined) { setClauses.push('tree_species = ?'); values.push(updates.treeSpecies); }
  if (updates.dateAdded !== undefined) { setClauses.push('date_added = ?'); values.push(updates.dateAdded); }
  if (updates.isActive !== undefined) { setClauses.push('is_active = ?'); values.push(updates.isActive ? 1 : 0); }

  if (setClauses.length === 0) return;
  values.push(id);
  await database.runAsync(`UPDATE tracked_apps SET ${setClauses.join(', ')} WHERE id = ?`, values);
}

function mapRowToTrackedApp(row: {
  id: string;
  name: string;
  icon_emoji: string;
  icon_color: string;
  tree_species: string;
  date_added: string;
  is_active: number;
}): TrackedApp {
  return {
    id: row.id,
    name: row.name,
    iconEmoji: row.icon_emoji,
    iconColor: row.icon_color,
    treeSpecies: row.tree_species as TreeSpecies,
    dateAdded: row.date_added,
    isActive: row.is_active === 1,
  };
}

// ---------------------------------------------------------------------------
// TreeStates CRUD
// ---------------------------------------------------------------------------
export async function createTreeState(trackedAppId: string): Promise<TreeState> {
  const database = await getDb();
  const id = generateId();
  const now = new Date().toISOString();
  await database.runAsync(
    `INSERT INTO tree_states (id, tracked_app_id, current_stage, total_growth_points, today_points, last_watered)
     VALUES (?, ?, 0, 0, 0, ?)`,
    [id, trackedAppId, now]
  );
  return {
    id,
    trackedAppId,
    currentStage: 0,
    totalGrowthPoints: 0,
    todayPoints: 0,
    lastWatered: now,
  };
}

export async function getTreeState(trackedAppId: string): Promise<TreeState | null> {
  const database = await getDb();
  const row = await database.getFirstAsync<{
    id: string;
    tracked_app_id: string;
    current_stage: number;
    total_growth_points: number;
    today_points: number;
    last_watered: string;
  }>(`SELECT * FROM tree_states WHERE tracked_app_id = ?`, [trackedAppId]);
  if (!row) return null;
  return mapRowToTreeState(row);
}

export async function getAllTreeStates(): Promise<TreeState[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<{
    id: string;
    tracked_app_id: string;
    current_stage: number;
    total_growth_points: number;
    today_points: number;
    last_watered: string;
  }>(`SELECT * FROM tree_states`);
  return rows.map(mapRowToTreeState);
}

export async function updateTreeState(
  trackedAppId: string,
  updates: Partial<Omit<TreeState, 'id' | 'trackedAppId'>>
): Promise<void> {
  const database = await getDb();
  const setClauses: string[] = [];
  const values: (string | number)[] = [];

  if (updates.currentStage !== undefined) { setClauses.push('current_stage = ?'); values.push(updates.currentStage); }
  if (updates.totalGrowthPoints !== undefined) { setClauses.push('total_growth_points = ?'); values.push(updates.totalGrowthPoints); }
  if (updates.todayPoints !== undefined) { setClauses.push('today_points = ?'); values.push(updates.todayPoints); }
  if (updates.lastWatered !== undefined) { setClauses.push('last_watered = ?'); values.push(updates.lastWatered); }

  if (setClauses.length === 0) return;
  values.push(trackedAppId);
  await database.runAsync(`UPDATE tree_states SET ${setClauses.join(', ')} WHERE tracked_app_id = ?`, values);
}

function mapRowToTreeState(row: {
  id: string;
  tracked_app_id: string;
  current_stage: number;
  total_growth_points: number;
  today_points: number;
  last_watered: string;
}): TreeState {
  return {
    id: row.id,
    trackedAppId: row.tracked_app_id,
    currentStage: row.current_stage as TreeStage,
    totalGrowthPoints: row.total_growth_points,
    todayPoints: row.today_points,
    lastWatered: row.last_watered,
  };
}

// ---------------------------------------------------------------------------
// GrowthRecords CRUD
// ---------------------------------------------------------------------------
export async function addRecord(record: Omit<GrowthRecord, 'id'>): Promise<GrowthRecord> {
  const database = await getDb();
  const id = generateId();
  await database.runAsync(
    `INSERT INTO growth_records (id, tracked_app_id, date, minutes_used, points_earned, source)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, record.trackedAppId, record.date, record.minutesUsed, record.pointsEarned, record.source]
  );
  return { id, ...record };
}

export async function getRecordsByDate(date: string): Promise<GrowthRecord[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<{
    id: string;
    tracked_app_id: string;
    date: string;
    minutes_used: number;
    points_earned: number;
    source: string;
  }>(`SELECT * FROM growth_records WHERE date = ?`, [date]);
  return rows.map(mapRowToGrowthRecord);
}

export async function getRecordsByApp(trackedAppId: string): Promise<GrowthRecord[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<{
    id: string;
    tracked_app_id: string;
    date: string;
    minutes_used: number;
    points_earned: number;
    source: string;
  }>(`SELECT * FROM growth_records WHERE tracked_app_id = ?`, [trackedAppId]);
  return rows.map(mapRowToGrowthRecord);
}

export async function getRecordsByDateRange(startDate: string, endDate: string): Promise<GrowthRecord[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<{
    id: string;
    tracked_app_id: string;
    date: string;
    minutes_used: number;
    points_earned: number;
    source: string;
  }>(`SELECT * FROM growth_records WHERE date >= ? AND date <= ? ORDER BY date ASC`, [startDate, endDate]);
  return rows.map(mapRowToGrowthRecord);
}

export async function getTodayRecords(): Promise<GrowthRecord[]> {
  const today = new Date().toISOString().split('T')[0];
  return getRecordsByDate(today);
}

function mapRowToGrowthRecord(row: {
  id: string;
  tracked_app_id: string;
  date: string;
  minutes_used: number;
  points_earned: number;
  source: string;
}): GrowthRecord {
  return {
    id: row.id,
    trackedAppId: row.tracked_app_id,
    date: row.date,
    minutesUsed: row.minutes_used,
    pointsEarned: row.points_earned,
    source: row.source as InputSource,
  };
}

// ---------------------------------------------------------------------------
// UserProfile CRUD
// ---------------------------------------------------------------------------
export async function getProfile(): Promise<UserProfile | null> {
  const database = await getDb();
  const row = await database.getFirstAsync<{
    id: string;
    forest_name: string;
    created_at: string;
    streak_count: number;
    longest_streak: number;
    total_trees: number;
  }>(`SELECT * FROM user_profile LIMIT 1`);
  if (!row) return null;
  return {
    id: row.id,
    forestName: row.forest_name,
    createdAt: row.created_at,
    streakCount: row.streak_count,
    longestStreak: row.longest_streak,
    totalTrees: row.total_trees,
  };
}

export async function createProfile(forestName: string): Promise<UserProfile> {
  const database = await getDb();
  const id = generateId();
  const now = new Date().toISOString();
  await database.runAsync(
    `INSERT INTO user_profile (id, forest_name, created_at, streak_count, longest_streak, total_trees)
     VALUES (?, ?, ?, 0, 0, 0)`,
    [id, forestName, now]
  );
  return {
    id,
    forestName,
    createdAt: now,
    streakCount: 0,
    longestStreak: 0,
    totalTrees: 0,
  };
}

export async function updateProfile(updates: Partial<Omit<UserProfile, 'id' | 'createdAt'>>): Promise<void> {
  const database = await getDb();
  const setClauses: string[] = [];
  const values: (string | number)[] = [];

  if (updates.forestName !== undefined) { setClauses.push('forest_name = ?'); values.push(updates.forestName); }
  if (updates.streakCount !== undefined) { setClauses.push('streak_count = ?'); values.push(updates.streakCount); }
  if (updates.longestStreak !== undefined) { setClauses.push('longest_streak = ?'); values.push(updates.longestStreak); }
  if (updates.totalTrees !== undefined) { setClauses.push('total_trees = ?'); values.push(updates.totalTrees); }

  if (setClauses.length === 0) return;
  await database.runAsync(`UPDATE user_profile SET ${setClauses.join(', ')} WHERE id = (SELECT id FROM user_profile LIMIT 1)`, values);
}

// ---------------------------------------------------------------------------
// Badges CRUD
// ---------------------------------------------------------------------------
export async function addBadge(badge: Omit<Badge, 'id'>): Promise<Badge> {
  const database = await getDb();
  const id = generateId();
  await database.runAsync(
    `INSERT INTO badges (id, type, date_earned, title, description)
     VALUES (?, ?, ?, ?, ?)`,
    [id, badge.type, badge.dateEarned, badge.title, badge.description]
  );
  return { id, ...badge };
}

export async function getBadges(): Promise<Badge[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<{
    id: string;
    type: string;
    date_earned: string;
    title: string;
    description: string;
  }>(`SELECT * FROM badges`);
  return rows.map((row) => ({
    id: row.id,
    type: row.type as BadgeType,
    dateEarned: row.date_earned,
    title: row.title,
    description: row.description,
  }));
}

export async function hasBadge(type: BadgeType): Promise<boolean> {
  const database = await getDb();
  const row = await database.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM badges WHERE type = ?`,
    [type]
  );
  return (row?.count ?? 0) > 0;
}

// ---------------------------------------------------------------------------
// TimerSessions CRUD
// ---------------------------------------------------------------------------
export async function startSession(trackedAppId: string): Promise<TimerSession> {
  const database = await getDb();
  const id = generateId();
  const now = new Date().toISOString();
  await database.runAsync(
    `INSERT INTO timer_sessions (id, tracked_app_id, start_time, end_time, minutes, is_active)
     VALUES (?, ?, ?, NULL, 0, 1)`,
    [id, trackedAppId, now]
  );
  return {
    id,
    trackedAppId,
    startTime: now,
    endTime: null,
    minutes: 0,
    isActive: true,
  };
}

export async function endSession(sessionId: string, minutes: number): Promise<void> {
  const database = await getDb();
  const now = new Date().toISOString();
  await database.runAsync(
    `UPDATE timer_sessions SET end_time = ?, minutes = ?, is_active = 0 WHERE id = ?`,
    [now, minutes, sessionId]
  );
}

export async function getActiveSession(): Promise<TimerSession | null> {
  const database = await getDb();
  const row = await database.getFirstAsync<{
    id: string;
    tracked_app_id: string;
    start_time: string;
    end_time: string | null;
    minutes: number;
    is_active: number;
  }>(`SELECT * FROM timer_sessions WHERE is_active = 1 LIMIT 1`);
  if (!row) return null;
  return mapRowToTimerSession(row);
}

export async function getSessionsByDate(date: string): Promise<TimerSession[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<{
    id: string;
    tracked_app_id: string;
    start_time: string;
    end_time: string | null;
    minutes: number;
    is_active: number;
  }>(`SELECT * FROM timer_sessions WHERE start_time LIKE ? ORDER BY start_time ASC`, [date + '%']);
  return rows.map(mapRowToTimerSession);
}

function mapRowToTimerSession(row: {
  id: string;
  tracked_app_id: string;
  start_time: string;
  end_time: string | null;
  minutes: number;
  is_active: number;
}): TimerSession {
  return {
    id: row.id,
    trackedAppId: row.tracked_app_id,
    startTime: row.start_time,
    endTime: row.end_time,
    minutes: row.minutes,
    isActive: row.is_active === 1,
  };
}
