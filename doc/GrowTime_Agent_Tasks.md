# GrowTime — Multi-Agent Claude Code Task Breakdown

> **Project**: GrowTime (Screen Time Forest App)
> **Stack**: Expo SDK 52+ / TypeScript / Expo Router / expo-sqlite / Zustand / React Native Reanimated / Lottie
> **Path**: A (Manual Input) — fully Expo Go compatible, Windows development
> **Agents**: 6 parallel Claude Code agents, each owning a distinct domain

---

## How to Use This Document

1. **Initialize the project first** (Agent 0 — you do this yourself or with one agent).
2. **Launch Agents 1–5 in parallel** — each agent works in its own folder/domain.
3. **Agent 6 (Integration)** runs last to wire everything together.
4. Each agent section contains: scope, files to create, dependencies, and the **exact prompt** to paste into Claude Code.

---

## Agent 0 — Project Scaffolding (Run First, Solo)

**Purpose**: Create the Expo project and install all dependencies so other agents have a working foundation.

### Prompt for Claude Code:

```
Create a new Expo project called "GrowTime" with the following setup:

1. Initialize with: npx create-expo-app GrowTime --template expo-template-blank-typescript
2. cd GrowTime
3. Install these dependencies:
   - npx expo install expo-router expo-sqlite expo-notifications expo-font expo-task-manager expo-background-fetch expo-haptics expo-image expo-linear-gradient expo-status-bar
   - npx expo install react-native-reanimated react-native-gesture-handler react-native-safe-area-context react-native-screens
   - npx expo install lottie-react-native @shopify/react-native-skia
   - npm install zustand immer date-fns
   - npm install -D @types/react

4. Set up Expo Router file-based routing:
   - Create app/ directory with _layout.tsx (root layout with Stack)
   - Create app/(tabs)/ directory with _layout.tsx (bottom tab navigator with 5 tabs: Forest, Log, Timer, History, Profile)
   - Create placeholder screens for each tab: index.tsx, log.tsx, timer.tsx, history.tsx, profile.tsx

5. Configure app.json:
   - name: "GrowTime"
   - slug: "growtime"
   - scheme: "growtime"
   - icon and splash placeholders
   - plugins: ["expo-router", "expo-font", "expo-notifications"]

6. Create this folder structure (empty folders are fine, agents will fill them):
   src/
   ├── components/
   │   ├── trees/
   │   ├── forest/
   │   ├── logging/
   │   ├── timer/
   │   ├── charts/
   │   └── common/
   ├── engine/
   ├── store/
   ├── db/
   ├── hooks/
   ├── utils/
   ├── constants/
   └── types/

7. Create src/types/index.ts with these TypeScript types:

export type TreeStage = 0 | 1 | 2 | 3 | 4 | 5;
export type InputSource = 'manual' | 'timer' | 'auto';

export interface TrackedApp {
  id: string;
  name: string;
  iconEmoji: string;
  iconColor: string;
  treeSpecies: TreeSpecies;
  dateAdded: string; // ISO date
  isActive: boolean;
}

export interface TreeState {
  id: string;
  trackedAppId: string;
  currentStage: TreeStage;
  totalGrowthPoints: number;
  todayPoints: number;
  lastWatered: string; // ISO date
}

export interface GrowthRecord {
  id: string;
  trackedAppId: string;
  date: string; // ISO date YYYY-MM-DD
  minutesUsed: number;
  pointsEarned: number;
  source: InputSource;
}

export interface UserProfile {
  id: string;
  forestName: string;
  createdAt: string;
  streakCount: number;
  longestStreak: number;
  totalTrees: number;
}

export interface Badge {
  id: string;
  type: BadgeType;
  dateEarned: string;
  title: string;
  description: string;
}

export interface TimerSession {
  id: string;
  trackedAppId: string;
  startTime: string;
  endTime: string | null;
  minutes: number;
  isActive: boolean;
}

export type TreeSpecies = 'oak' | 'cherry' | 'pine' | 'maple' | 'willow' | 'bamboo' | 'palm' | 'birch';

export type BadgeType =
  | 'first_tree'
  | 'streak_7'
  | 'streak_30'
  | 'streak_100'
  | 'grand_tree'
  | 'five_trees'
  | 'ten_trees'
  | 'early_bird'
  | 'night_owl'
  | 'balanced';

export interface GrowthStageConfig {
  stage: TreeStage;
  name: string;
  pointsRequired: number;
  description: string;
}

export const GROWTH_STAGES: GrowthStageConfig[] = [
  { stage: 0, name: 'Seed', pointsRequired: 0, description: 'A small seed in soil' },
  { stage: 1, name: 'Sprout', pointsRequired: 50, description: 'Green shoot breaking through' },
  { stage: 2, name: 'Sapling', pointsRequired: 200, description: 'Small trunk with leaves' },
  { stage: 3, name: 'Young Tree', pointsRequired: 600, description: 'Medium tree with branches' },
  { stage: 4, name: 'Mature Tree', pointsRequired: 1500, description: 'Full canopy, thick trunk' },
  { stage: 5, name: 'Grand Tree', pointsRequired: 4000, description: 'Majestic, rich foliage' },
];

8. Create src/constants/theme.ts with the color palette:

export const COLORS = {
  primaryGreen: '#2D6A4F',
  lightGreen: '#D8F3DC',
  accentGold: '#E9C46A',
  earthBrown: '#8B5E3C',
  skyBlue: '#A8DADC',
  darkForest: '#1B4332',
  warningAmber: '#F4A261',
  dangerRed: '#E76F51',
  white: '#FFFFFF',
  offWhite: '#F8F9FA',
  gray100: '#F1F3F5',
  gray200: '#DEE2E6',
  gray400: '#ADB5BD',
  gray600: '#6B7280',
  gray800: '#343A40',
  black: '#212529',
};

export const TREE_COLORS: Record<string, string> = {
  oak: '#2D6A4F',
  cherry: '#E76F51',
  pine: '#1B4332',
  maple: '#E9C46A',
  willow: '#74C69D',
  bamboo: '#52B788',
  palm: '#40916C',
  birch: '#D8F3DC',
};

export const SPACING = {
  xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48,
};

export const FONT_SIZE = {
  xs: 12, sm: 14, md: 16, lg: 20, xl: 24, xxl: 32, display: 40,
};

Make sure the project runs with `npx expo start` without errors. Verify by checking that the tab navigator renders with 5 placeholder tabs.
```

---

## Agent 1 — Database & State Management

**Scope**: SQLite database, Zustand stores, all data persistence logic.
**Files owned**: `src/db/`, `src/store/`, `src/hooks/useDatabase.ts`
**No UI** — this agent writes only data logic.

### Prompt for Claude Code:

```
You are working on the GrowTime Expo app. Your job is to build the DATABASE LAYER and STATE MANAGEMENT. You do NOT build any UI — only data logic.

Read the types from src/types/index.ts and the constants from src/constants/theme.ts to understand the data model.

Build the following:

## 1. Database (src/db/database.ts)

Using expo-sqlite (the modern async API, NOT the legacy one), create:

- initDatabase() — creates all tables if not exist:
  - tracked_apps (id TEXT PRIMARY KEY, name TEXT, icon_emoji TEXT, icon_color TEXT, tree_species TEXT, date_added TEXT, is_active INTEGER)
  - tree_states (id TEXT PRIMARY KEY, tracked_app_id TEXT REFERENCES tracked_apps(id), current_stage INTEGER, total_growth_points REAL, today_points REAL, last_watered TEXT)
  - growth_records (id TEXT PRIMARY KEY, tracked_app_id TEXT REFERENCES tracked_apps(id), date TEXT, minutes_used REAL, points_earned REAL, source TEXT)
  - user_profile (id TEXT PRIMARY KEY, forest_name TEXT, created_at TEXT, streak_count INTEGER, longest_streak INTEGER, total_trees INTEGER)
  - badges (id TEXT PRIMARY KEY, type TEXT, date_earned TEXT, title TEXT, description TEXT)
  - timer_sessions (id TEXT PRIMARY KEY, tracked_app_id TEXT REFERENCES tracked_apps(id), start_time TEXT, end_time TEXT, minutes REAL, is_active INTEGER)

- CRUD functions for each table:
  - TrackedApps: addApp, removeApp, getApps, getActiveApps, updateApp
  - TreeStates: getTreeState, getAllTreeStates, updateTreeState, createTreeState
  - GrowthRecords: addRecord, getRecordsByDate, getRecordsByApp, getRecordsByDateRange, getTodayRecords
  - UserProfile: getProfile, createProfile, updateProfile
  - Badges: addBadge, getBadges, hasBadge
  - TimerSessions: startSession, endSession, getActiveSession, getSessionsByDate

Use crypto.randomUUID() or a simple ID generator for IDs. Use ISO date strings.

## 2. Zustand Stores

### src/store/forestStore.ts
Manages the forest state (all trees):
- State: trees (TreeState[]), trackedApps (TrackedApp[]), isLoading boolean
- Actions: loadForest(), addTrackedApp(app), removeTrackedApp(id), updateTreeGrowth(appId, points), refreshTodayPoints()
- On loadForest(), read from SQLite and populate state
- All mutations should write-through to SQLite AND update Zustand state

### src/store/timerStore.ts
Manages the focus timer:
- State: activeSession (TimerSession | null), elapsedSeconds number, isRunning boolean
- Actions: startTimer(appId), pauseTimer(), resumeTimer(), stopTimer(), tick()
- startTimer creates a new TimerSession in DB
- stopTimer calculates minutes and writes to DB

### src/store/userStore.ts
Manages user profile and badges:
- State: profile (UserProfile | null), badges (Badge[]), todaySummary object
- Actions: loadProfile(), updateStreak(), checkAndAwardBadges(), getTodaySummary()
- Streak logic: check if user logged any data yesterday. If yes, increment. If no, reset to 0.
- Badge checks: first_tree (first app added), streak_7/30/100, grand_tree (any tree reaches stage 5), five_trees, ten_trees

### src/store/logStore.ts
Manages the manual logging flow:
- State: todayLogs (Map<appId, minutes>), isSaving boolean
- Actions: setMinutes(appId, minutes), saveDayLog(), loadTodayLogs()
- saveDayLog() should calculate growth points using the growth engine, create GrowthRecords, update TreeStates

## 3. Hook: src/hooks/useDatabase.ts
A hook that calls initDatabase() on app startup and exposes a ready boolean.

## Important rules:
- Use `import * as SQLite from 'expo-sqlite'` with the ASYNC API (openDatabaseAsync)
- Generate IDs with Date.now().toString(36) + Math.random().toString(36).slice(2)
- All async functions should have proper error handling with try/catch
- Export everything cleanly with barrel exports (index.ts files)
- Do NOT create any React components or screens
- Test by adding console.log statements that verify basic CRUD works

Write clean, well-typed TypeScript. Every function should have proper parameter and return types.
```

---

## Agent 2 — Growth Engine & Game Logic

**Scope**: Point calculation, stage transitions, streak logic, badge rules.
**Files owned**: `src/engine/`
**No UI** — pure logic/math.

### Prompt for Claude Code:

```
You are working on the GrowTime Expo app. Your job is to build the GROWTH ENGINE — the core game logic that converts screen time into tree growth. You do NOT build any UI.

Read the types from src/types/index.ts (especially GrowthStageConfig, GROWTH_STAGES, TreeStage).

Build the following files:

## 1. src/engine/growthCalculator.ts

### calculateGrowthPoints(minutesUsed: number): number
Converts daily minutes into growth points with diminishing returns:
- 0–30 min: 1.0 point per minute
- 30–60 min: 0.5 points per minute
- 60–90 min: 0.25 points per minute
- 90+ min: 0.1 points per minute

Example: 45 min = 30×1.0 + 15×0.5 = 37.5 points

### getStageForPoints(totalPoints: number): TreeStage
Returns the current stage (0-5) based on total accumulated points.
Uses GROWTH_STAGES thresholds: 0, 50, 200, 600, 1500, 4000.

### getProgressToNextStage(totalPoints: number): { current: TreeStage, next: TreeStage | null, progress: number, pointsNeeded: number, pointsIntoStage: number }
Returns progress percentage (0-1) toward the next stage.
If already at Grand Tree (stage 5), next is null and progress is 1.

### getTreeHealth(todayMinutes: number): 'thriving' | 'healthy' | 'okay' | 'stressed' | 'wilting'
Based on today's usage:
- 0 min: 'wilting' (not used at all)
- 1–15 min: 'okay'
- 15–45 min: 'thriving'
- 45–90 min: 'healthy'
- 90+ min: 'stressed' (overuse)

### getDailyGrowthSummary(records: GrowthRecord[]): { totalMinutes: number, totalPoints: number, topApp: string | null, treesThatGrew: string[] }
Summarizes a day's growth across all apps.

## 2. src/engine/streakCalculator.ts

### calculateStreak(records: GrowthRecord[], today: string): { currentStreak: number, longestStreak: number }
Given all growth records and today's date, calculate:
- Current streak: consecutive days (including today) with at least one log entry
- Longest streak: the longest consecutive run ever

### isStreakAtRisk(lastLogDate: string, now: Date): boolean
Returns true if the user hasn't logged today and it's past 8 PM (reminding them to log).

## 3. src/engine/badgeChecker.ts

### checkForNewBadges(context: BadgeContext): Badge[]
Where BadgeContext is:
{
  totalTrees: number;
  treesAtStage: Map<TreeStage, number>;
  currentStreak: number;
  longestStreak: number;
  totalRecords: number;
  existingBadges: Badge[];
}

Returns array of newly earned badges (ones not already in existingBadges).

Badge rules:
- first_tree: totalTrees >= 1
- five_trees: totalTrees >= 5
- ten_trees: totalTrees >= 10
- streak_7: currentStreak >= 7
- streak_30: currentStreak >= 30
- streak_100: currentStreak >= 100
- grand_tree: any tree at stage 5
- early_bird: any log recorded before 8 AM (add this to context)
- night_owl: any log recorded after 10 PM
- balanced: all active trees within 1 stage of each other (no tree is more than 1 stage ahead/behind)

Each badge should have a title and description string.

## 4. src/engine/index.ts
Barrel export for everything.

## Important rules:
- Pure functions only — no side effects, no database calls, no React
- 100% deterministic — same input always produces same output
- Use date-fns for all date operations (parseISO, format, differenceInDays, etc.)
- Write comprehensive JSDoc comments for each function
- Export a BADGE_DEFINITIONS constant mapping BadgeType to { title, description, emoji }
- All functions must be well-typed with no `any`

This engine is the heart of the app. Make it bulletproof.
```

---

## Agent 3 — Tree & Forest Visuals

**Scope**: Tree components, forest canvas, all visual/animation work.
**Files owned**: `src/components/trees/`, `src/components/forest/`
**This agent builds the most visually important part of the app.**

### Prompt for Claude Code:

```
You are working on the GrowTime Expo app. Your job is to build the TREE VISUALS and FOREST VIEW — the core visual experience. This is the most important visual part of the app.

Read the types from src/types/index.ts (TreeState, TreeStage, TreeSpecies) and colors from src/constants/theme.ts.

Since we don't have Lottie animation files yet, build trees programmatically using React Native views and react-native-reanimated for animations.

Build the following:

## 1. src/components/trees/TreeView.tsx

A component that renders a single tree based on its stage and species.

Props:
- stage: TreeStage (0-5)
- species: TreeSpecies
- health: 'thriving' | 'healthy' | 'okay' | 'stressed' | 'wilting'
- size: 'small' | 'medium' | 'large' (for widget vs detail vs forest view)
- animated: boolean (whether to show idle animations)

The tree should be built from React Native Views with styled shapes:
- Stage 0 (Seed): Small brown circle in soil mound
- Stage 1 (Sprout): Thin green stem with 2 tiny leaves poking from soil
- Stage 2 (Sapling): Thin trunk (brown rect) with small round canopy (green circle)
- Stage 3 (Young Tree): Thicker trunk, medium canopy with 2-3 branch shapes
- Stage 4 (Mature): Wide trunk, full round canopy, maybe a small bird
- Stage 5 (Grand): Largest trunk, luxurious multi-layered canopy, flowers/fruit dots

Each species should have different canopy colors (use TREE_COLORS from theme).
Cherry = pink canopy, Pine = triangular canopy (like a Christmas tree shape), Oak = round wide canopy, etc.

Add subtle idle animations with react-native-reanimated:
- Gentle canopy sway (rotate -2deg to +2deg, 3s loop)
- Leaf particles floating (small dots drifting down for 'thriving' health)
- Slight trunk flex in wind
- Health affects visuals: 'wilting' = desaturated/droopy, 'stressed' = slightly yellow leaves

Use react-native-reanimated's useSharedValue, useAnimatedStyle, withRepeat, withTiming.

## 2. src/components/trees/TreePlot.tsx

A wrapper that shows a tree on its "plot" — includes:
- The TreeView component
- A soil/ground element below the tree
- The app name label below the ground
- App icon emoji next to the name
- A small growth progress bar (thin, colored bar showing progress to next stage)
- Tap handler (onPress prop)

Props:
- treeState: TreeState
- trackedApp: TrackedApp
- health: string
- size: 'small' | 'medium' | 'large'
- onPress: () => void

## 3. src/components/forest/ForestView.tsx

The main forest canvas showing ALL the user's trees in a garden layout.

Props:
- trees: TreeState[]
- apps: TrackedApp[]
- onTreePress: (appId: string) => void

Layout logic:
- If 1-3 trees: single row, centered, large size
- If 4-6 trees: two rows (3 + remaining), medium size
- If 7-10 trees: two rows or scrollable, small-medium size
- 10+ trees: scrollable grid, small size

Add a beautiful background:
- Sky gradient at top (light blue to white) using expo-linear-gradient
- Green grass/ground area at bottom
- Maybe small decorative elements (tiny flowers, rocks) scattered on the ground

The forest should feel alive:
- Stagger the tree idle animations so they don't sway in sync
- Add a very subtle parallax effect on scroll if trees overflow

## 4. src/components/forest/ForestHeader.tsx

Stats bar above the forest:
- Forest name (editable)
- Total trees count
- Current streak with fire emoji
- Today's total growth points

Style it as a clean card with the forest green theme.

## 5. src/components/trees/GrowthAnimation.tsx

A celebration overlay that plays when a tree levels up:
- Burst of particles (leaves, sparkles) around the tree
- The tree smoothly transitions from old stage to new stage
- A banner slides in: "🌱 GoodNotes grew to Sapling!"
- Auto-dismisses after 3 seconds

Use react-native-reanimated for all animations. Entering/exiting with FadeIn, SlideInDown, etc.

## Important rules:
- Use react-native-reanimated (NOT Animated from react-native) for all animations
- Trees must look GOOD — spend time on the visual details. This is what users see 90% of the time.
- All components must accept a size prop and scale appropriately
- Use the COLORS and TREE_COLORS from src/constants/theme.ts
- Every component should be well-typed with proper interfaces
- Make trees visually distinct per species — don't make them all look the same
- Export everything via src/components/trees/index.ts and src/components/forest/index.ts
```

---

## Agent 4 — Screens & Navigation (Logging, Timer, History)

**Scope**: All interactive screens except the forest home screen.
**Files owned**: `app/(tabs)/log.tsx`, `app/(tabs)/timer.tsx`, `app/(tabs)/history.tsx`, `app/(tabs)/profile.tsx`, `app/tree-detail.tsx`, `app/onboarding/`, `src/components/logging/`, `src/components/timer/`, `src/components/charts/`, `src/components/common/`

### Prompt for Claude Code:

```
You are working on the GrowTime Expo app. Your job is to build all the SCREENS AND UI except the forest home screen (another agent handles that).

Read the types from src/types/index.ts and colors from src/constants/theme.ts.

Assume the following already exist (import from them but don't modify):
- src/store/forestStore.ts (has: trees, trackedApps, addTrackedApp, updateTreeGrowth, loadForest)
- src/store/timerStore.ts (has: activeSession, elapsedSeconds, isRunning, startTimer, stopTimer, pauseTimer, tick)
- src/store/logStore.ts (has: todayLogs, setMinutes, saveDayLog, loadTodayLogs)
- src/store/userStore.ts (has: profile, badges, loadProfile, getTodaySummary)
- src/engine/ (has: calculateGrowthPoints, getProgressToNextStage, getTreeHealth)

If these don't exist yet, create mock/placeholder versions that you'll note need to be wired up later.

Build the following:

## 1. Common Components (src/components/common/)

### Button.tsx — Reusable button with variants: 'primary' (green), 'secondary' (outline), 'ghost' (text only). Props: title, onPress, variant, disabled, loading.

### Card.tsx — Rounded card container with shadow. Props: children, style, onPress (optional).

### ProgressBar.tsx — Thin animated progress bar. Props: progress (0-1), color, height.

### AppIcon.tsx — Displays an app's emoji icon in a colored circle. Props: emoji, color, size.

### EmptyState.tsx — Shown when a list is empty. Props: emoji, title, subtitle, actionLabel, onAction.

## 2. Log Screen (app/(tabs)/log.tsx)

The manual logging screen where users enter daily app usage.

Layout:
- Header: "Log Today's Usage" with date
- List of tracked apps, each showing:
  - App icon + name
  - Slider (0 to 180 min) with current value displayed
  - Quick-tap buttons: 15min, 30min, 60min, 90min
  - Points preview: "= X growth points" (calculated live using calculateGrowthPoints)
- "Save Today's Log" button at bottom
- After saving: show a brief success animation and navigate to forest view

If no apps are tracked yet, show an EmptyState directing user to add apps.

## 3. Timer Screen (app/(tabs)/timer.tsx)

A focus timer for tracking one app at a time.

Layout:
- Large circular timer display (animated ring that fills as time passes)
- App selector dropdown at top (pick which app you're timing)
- Big Start/Pause/Stop buttons
- Elapsed time in MM:SS format, large and centered
- Below: estimated growth points for current session
- Session history for today at the bottom (list of completed sessions)

Use react-native-reanimated for the circular progress animation.
The timer should work using setInterval in a useEffect (tick every second while isRunning).

## 4. History Screen (app/(tabs)/history.tsx)

Growth trends and history.

Layout:
- Tab switcher: "Weekly" | "Monthly" | "All Time"
- Line chart showing total growth points per day (use a simple custom chart with react-native-reanimated or just styled Views as bars)
- Below chart: list of daily summaries (date, total minutes, total points, which trees grew)
- Streak display: current streak and longest streak with fire emoji

For the chart, create a simple BarChart component (src/components/charts/BarChart.tsx):
- Array of { label: string, value: number, color: string }
- Renders vertical bars with labels below
- Animated entry (bars grow from 0 to value)

## 5. Profile Screen (app/(tabs)/profile.tsx)

User profile and settings.

Layout:
- Forest name (editable text input)
- Stats grid: Total Trees, Current Streak, Longest Streak, Total Points
- "Manage Apps" section:
  - List of tracked apps with delete (swipe or button)
  - "Add New App" button → opens app picker modal
- Achievements section: grid of badge cards (locked ones are grayed out)
- Settings: notification toggle, theme toggle (light/dark), "Export Data", "Reset Forest"

## 6. App Picker Modal (src/components/logging/AppPicker.tsx)

A modal/bottom sheet for adding new tracked apps.

- Search bar at top
- Preset categories: Productivity, Social, Games, Education, Health, Entertainment, Other
- List of common apps with emoji icons (hardcoded list of ~50 popular apps):
  e.g., { name: 'GoodNotes', emoji: '📝', category: 'Productivity', suggestedSpecies: 'oak' }
- "Custom App" option at bottom where user types a name and picks an emoji
- User selects an app → picks a tree species → app is added

Hardcode a good list of popular apps across categories.

## 7. Tree Detail Screen (app/tree-detail.tsx)

Accessed when tapping a tree in the forest. Shows deep info about one tree.

Layout:
- Large TreeView (import from src/components/trees/) or placeholder
- App name, icon, species name
- Current stage with progress bar to next stage
- Stats: total points, days tracked, average daily minutes
- Growth history chart (last 7 days bar chart)
- "Log Time" quick action button
- "Change Species" option

Use Expo Router's useLocalSearchParams to receive the appId.

## 8. Onboarding (app/onboarding/)

3-screen onboarding flow:
- Screen 1: Welcome — "Grow your focus, one tree at a time." with a tree illustration (can be emoji-based for now: 🌱🌳)
- Screen 2: How It Works — "Track your app usage. Each app becomes a tree. Use apps mindfully and watch your forest thrive."
- Screen 3: Choose Your Apps — embedded AppPicker to select initial 1-3 apps

Use a horizontal FlatList/ScrollView with pagination dots.
After completing onboarding, save a flag to AsyncStorage so it doesn't show again.

## Important rules:
- Use the COLORS and SPACING from src/constants/theme.ts for ALL styling
- Every screen should look polished — proper spacing, rounded corners, consistent fonts
- Use react-native-reanimated for entrance animations on screens (FadeIn, SlideInUp)
- Handle loading states (show skeletons or spinners while data loads)
- Handle empty states (no data yet? show helpful EmptyState components)
- All screens must be scrollable (wrap in ScrollView) in case content overflows
- Import stores with: const { trees } = useForestStore() (or create mock stores if they don't exist yet)
- Use expo-haptics for tactile feedback on button presses
- Export all common components via src/components/common/index.ts
```

---

## Agent 5 — Notifications, Background Tasks & Utilities

**Scope**: Notification scheduling, background refresh, date utils, app-wide providers.
**Files owned**: `src/utils/`, `src/hooks/` (except useDatabase), `app/_layout.tsx` (providers)

### Prompt for Claude Code:

```
You are working on the GrowTime Expo app. Your job is to build NOTIFICATIONS, BACKGROUND TASKS, and UTILITY FUNCTIONS. You also set up the root app providers.

Read the types from src/types/index.ts and colors from src/constants/theme.ts.

Build the following:

## 1. Notifications (src/utils/notifications.ts)

Using expo-notifications:

### requestNotificationPermissions(): Promise<boolean>
Request permission, return whether granted.

### scheduleDailyReminder(hour: number, minute: number): Promise<string>
Schedule a daily repeating notification:
- Title: "🌳 Time to tend your forest!"
- Body: "Log today's app usage and watch your trees grow."
- Fires at the specified hour/minute daily
- Returns the notification ID for cancellation

### scheduleMilestoneNotification(treeName: string, stageName: string, delay: number): Promise<void>
Schedule a one-time notification (with delay in seconds):
- Title: "🎉 {treeName} leveled up!"
- Body: "Your {treeName} tree grew to {stageName}! Keep it going."

### scheduleStreakRiskNotification(): Promise<void>
Schedule for 8 PM daily:
- Title: "⏰ Don't break your streak!"
- Body: "You haven't logged today. Quick — log your usage to keep your streak alive!"
- Only fires if no log exists for today (check this in the handler)

### cancelAllNotifications(): Promise<void>
### cancelNotification(id: string): Promise<void>

## 2. Background Tasks (src/utils/backgroundTasks.ts)

Using expo-task-manager and expo-background-fetch:

### registerBackgroundFetch(): Promise<void>
Register a background task that runs periodically (minimum 15 min on iOS):
- Task name: 'GROWTIME_BACKGROUND_REFRESH'
- On trigger: check if day has changed since last check. If yes, reset todayPoints on all trees. Calculate yesterday's streak.
- This ensures the app stays fresh even if the user doesn't open it daily.

### registerTimerBackground(): Promise<void>
If a timer is running when the app backgrounds, keep tracking.
Note: expo-task-manager has limits — document what works and what doesn't.

## 3. Date Utilities (src/utils/dateUtils.ts)

Using date-fns:

### getToday(): string — returns YYYY-MM-DD
### getYesterday(): string — returns YYYY-MM-DD
### formatDate(isoString: string): string — returns "Mon, Mar 16"
### formatTime(seconds: number): string — returns "05:32" (MM:SS)
### formatMinutes(minutes: number): string — returns "1h 30m" or "45m"
### isToday(dateString: string): boolean
### isYesterday(dateString: string): boolean
### getDaysInRange(start: string, end: string): string[] — returns array of YYYY-MM-DD between dates
### getWeekDates(): string[] — returns last 7 days as YYYY-MM-DD
### getMonthDates(): string[] — returns last 30 days as YYYY-MM-DD

## 4. ID Generator (src/utils/idGenerator.ts)

### generateId(): string
Returns a unique ID: timestamp base36 + random chars. Example: "lq2x5f_a8k3m"

## 5. Haptics (src/utils/haptics.ts)

Using expo-haptics:

### lightTap(): void — Haptics.impactAsync(ImpactFeedbackStyle.Light)
### mediumTap(): void — Haptics.impactAsync(ImpactFeedbackStyle.Medium)
### successHaptic(): void — Haptics.notificationAsync(NotificationFeedbackType.Success)
### errorHaptic(): void — Haptics.notificationAsync(NotificationFeedbackType.Error)

## 6. Hooks

### src/hooks/useAppState.ts
Detects app foreground/background transitions using AppState.
Returns: { isActive: boolean, lastActiveTime: Date | null }
Useful for: resuming timer, refreshing data when app comes to foreground.

### src/hooks/useTimer.ts
A hook that wraps the timer store and provides:
- elapsedFormatted: string (MM:SS)
- progressPercent: number (0-1, based on a configurable target like 30 min)
- startTimer, stopTimer, pauseTimer, resumeTimer
- Uses setInterval internally, cleans up on unmount

## 7. App Providers (update app/_layout.tsx)

Set up the root layout with necessary providers:
- DatabaseProvider (calls initDatabase, shows loading screen until ready)
- Load custom fonts with expo-font (Nunito Bold for display, system default for body)
- StatusBar configuration (dark-content)
- SafeAreaProvider
- Initialize notification listeners
- Call loadForest() and loadProfile() on mount

Structure:
function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const [fontsLoaded] = useFonts({ 'Nunito-Bold': require('../assets/fonts/Nunito-Bold.ttf') });
  // ... init logic
  if (!dbReady || !fontsLoaded) return <SplashScreen />;
  return <Stack />;
}

Note: If Nunito font file isn't available, use expo-google-fonts or just use system fonts for now with a TODO comment.

## Important rules:
- All exports should be barrel-exported from src/utils/index.ts and src/hooks/index.ts
- Proper error handling everywhere (try/catch with console.error)
- Use TypeScript strict mode — no `any` types
- Document each function with JSDoc comments
- Make notifications work in Expo Go (they do, but with some limitations — document these)
```

---

## Agent 6 — Integration & Forest Home Screen (Run Last)

**Scope**: Wire everything together, build the forest home screen, fix any cross-agent issues.
**Files owned**: `app/(tabs)/index.tsx` (forest home), final integration of all modules.

### Prompt for Claude Code:

```
You are the INTEGRATION AGENT for the GrowTime Expo app. Other agents have built individual modules. Your job is to WIRE EVERYTHING TOGETHER and build the forest home screen.

## Your tasks:

### 1. Forest Home Screen (app/(tabs)/index.tsx)

This is the main screen users see. It assembles components from other agents:

- Import ForestView from src/components/forest/ForestView
- Import ForestHeader from src/components/forest/ForestHeader
- Import GrowthAnimation from src/components/trees/GrowthAnimation
- Import from stores: useForestStore, useUserStore

Layout:
- ForestHeader at top (streak, stats)
- ForestView filling the rest of the screen
- Floating "+" button (bottom right) to quick-add an app
- When a tree is tapped → navigate to tree-detail screen with the appId
- Pull-to-refresh to reload data
- GrowthAnimation overlay when a tree levels up

On mount:
- Call loadForest() and loadProfile()
- Calculate health for each tree using getTreeHealth from engine
- Check for new badges using badgeChecker

### 2. Cross-Module Wiring

Go through the entire codebase and fix any integration issues:

- Ensure all stores properly call database functions (db layer)
- Ensure the log screen's "Save" button properly calls:
  1. calculateGrowthPoints() from engine
  2. forestStore.updateTreeGrowth() to update tree state
  3. userStore.checkAndAwardBadges() to check for new badges
  4. Schedule milestone notification if a tree leveled up
- Ensure the timer's "Stop" button properly logs the session and triggers growth
- Ensure onboarding completion saves selected apps to the database
- Ensure the profile screen's "Add App" properly creates a new tree in the forest

### 3. Tab Bar Styling

Update app/(tabs)/_layout.tsx:
- Custom tab bar colors: active = COLORS.primaryGreen, inactive = COLORS.gray400
- Tab icons (use emoji or expo vector icons if installed):
  - Forest: 🌳 (tree)
  - Log: 📝 (pencil)
  - Timer: ⏱️ (timer)
  - History: 📊 (chart)
  - Profile: 👤 (person)
- Background: white
- Style the tab bar to look clean and modern

### 4. Navigation Flow

Verify and fix the navigation:
- app/_layout.tsx: Root Stack
  - (tabs) group: main app
  - onboarding group: shown on first launch
  - tree-detail: modal screen (stack push from forest)
- First launch detection: check AsyncStorage for 'onboarding_complete'
- After onboarding → navigate to (tabs)
- tree-detail receives appId param and displays that tree's details

### 5. Final Checks

- Run `npx expo start` and verify no import errors
- Check that all store actions write to database AND update state
- Verify the growth flow end-to-end: Log time → points calculated → tree updated → forest reflects changes
- Check that navigation works between all screens
- Fix any TypeScript errors
- Add any missing imports or barrel exports

## Important rules:
- Don't rewrite other agents' code unless there's a bug — just wire things together
- If a module is missing or incomplete, create a minimal working placeholder
- The app should be fully functional after your work — someone should be able to scan the Expo Go QR code and use the app
- Focus on making the forest home screen beautiful — it's the hero screen
- Test the full user flow: Onboarding → Add Apps → Log Time → See Trees Grow
```

---

## Execution Order Summary

| Order | Agent | Focus | Depends On | Est. Time |
|-------|-------|-------|-----------|-----------|
| 0 | Scaffolding | Project setup, types, theme | Nothing | 15 min |
| 1 | Database & State | SQLite, Zustand stores | Agent 0 | 45 min |
| 2 | Growth Engine | Points, streaks, badges | Agent 0 (types only) | 30 min |
| 3 | Tree Visuals | TreeView, ForestView, animations | Agent 0 | 60 min |
| 4 | Screens & UI | Log, Timer, History, Profile, Onboarding | Agent 0 | 60 min |
| 5 | Utils & Infra | Notifications, background, providers | Agent 0 | 30 min |
| 6 | Integration | Wire together, forest home, final QA | Agents 1–5 | 45 min |

**Agents 1–5 can run in parallel** after Agent 0 completes.
**Agent 6 runs after all others finish.**

---

## Tips for Running Multiple Claude Code Agents

1. **Open separate terminal windows** — one per agent, each in the same project directory.
2. **Copy-paste the exact prompt** for each agent into its Claude Code session.
3. **Let Agent 0 finish first** before starting others (they need the project structure).
4. **Agents 1–5 won't conflict** because they own different files/folders.
5. **If an agent needs something from another agent's domain**, tell it to create a placeholder interface and move on.
6. **Agent 6 is the cleanup crew** — it resolves any mismatches between agents.
7. **After Agent 6**, do a manual test run with `npx expo start` and fix any remaining issues.

---

## Quick Command Reference

```bash
# Start the project
cd GrowTime
npx expo start

# Scan QR with iPhone (Expo Go app)
# Or press 'w' for web preview

# Build for iOS (when ready)
npx eas-cli build --platform ios

# Submit to App Store
npx eas-cli submit --platform ios
```
