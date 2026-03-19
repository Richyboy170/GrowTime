import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  FlatList,
  TextInput,
  TouchableOpacity,
  Pressable,
  ScrollView,
} from 'react-native';
import { COLORS, SPACING, FONT_SIZE } from '../../constants/theme';
import type { TreeSpecies } from '../../types';
import { lightTap } from '../../utils/haptics';

interface PresetApp {
  name: string;
  emoji: string;
  category: string;
  suggestedSpecies: TreeSpecies;
}

const PRESET_APPS: PresetApp[] = [
  // Productivity
  { name: 'GoodNotes', emoji: '📝', category: 'Productivity', suggestedSpecies: 'oak' },
  { name: 'Notion', emoji: '📋', category: 'Productivity', suggestedSpecies: 'oak' },
  { name: 'Obsidian', emoji: '💎', category: 'Productivity', suggestedSpecies: 'birch' },
  { name: 'Google Docs', emoji: '📄', category: 'Productivity', suggestedSpecies: 'oak' },
  { name: 'Todoist', emoji: '✅', category: 'Productivity', suggestedSpecies: 'bamboo' },
  { name: 'Trello', emoji: '📌', category: 'Productivity', suggestedSpecies: 'maple' },
  { name: 'Slack', emoji: '💬', category: 'Productivity', suggestedSpecies: 'willow' },
  { name: 'Microsoft Teams', emoji: '👥', category: 'Productivity', suggestedSpecies: 'oak' },
  { name: 'Zoom', emoji: '📹', category: 'Productivity', suggestedSpecies: 'pine' },
  { name: 'Excel', emoji: '📊', category: 'Productivity', suggestedSpecies: 'bamboo' },
  // Social
  { name: 'Instagram', emoji: '📸', category: 'Social', suggestedSpecies: 'cherry' },
  { name: 'TikTok', emoji: '🎵', category: 'Social', suggestedSpecies: 'bamboo' },
  { name: 'Twitter / X', emoji: '🐦', category: 'Social', suggestedSpecies: 'birch' },
  { name: 'Facebook', emoji: '👤', category: 'Social', suggestedSpecies: 'oak' },
  { name: 'Snapchat', emoji: '👻', category: 'Social', suggestedSpecies: 'willow' },
  { name: 'Reddit', emoji: '🤖', category: 'Social', suggestedSpecies: 'pine' },
  { name: 'WhatsApp', emoji: '💚', category: 'Social', suggestedSpecies: 'bamboo' },
  { name: 'Discord', emoji: '🎮', category: 'Social', suggestedSpecies: 'maple' },
  { name: 'Threads', emoji: '🧵', category: 'Social', suggestedSpecies: 'birch' },
  { name: 'LinkedIn', emoji: '💼', category: 'Social', suggestedSpecies: 'oak' },
  // Games
  { name: 'Roblox', emoji: '🎲', category: 'Games', suggestedSpecies: 'palm' },
  { name: 'Minecraft', emoji: '⛏️', category: 'Games', suggestedSpecies: 'oak' },
  { name: 'Genshin Impact', emoji: '⚔️', category: 'Games', suggestedSpecies: 'cherry' },
  { name: 'Clash Royale', emoji: '🏰', category: 'Games', suggestedSpecies: 'pine' },
  { name: 'Fortnite', emoji: '🔫', category: 'Games', suggestedSpecies: 'palm' },
  { name: 'Candy Crush', emoji: '🍬', category: 'Games', suggestedSpecies: 'cherry' },
  { name: 'Among Us', emoji: '🚀', category: 'Games', suggestedSpecies: 'bamboo' },
  { name: 'Pokemon GO', emoji: '🎯', category: 'Games', suggestedSpecies: 'willow' },
  // Education
  { name: 'Duolingo', emoji: '🦉', category: 'Education', suggestedSpecies: 'bamboo' },
  { name: 'Khan Academy', emoji: '🎓', category: 'Education', suggestedSpecies: 'oak' },
  { name: 'Coursera', emoji: '📚', category: 'Education', suggestedSpecies: 'pine' },
  { name: 'Quizlet', emoji: '🃏', category: 'Education', suggestedSpecies: 'birch' },
  { name: 'Anki', emoji: '🧠', category: 'Education', suggestedSpecies: 'maple' },
  { name: 'Photomath', emoji: '🔢', category: 'Education', suggestedSpecies: 'bamboo' },
  // Health
  { name: 'Strava', emoji: '🏃', category: 'Health', suggestedSpecies: 'pine' },
  { name: 'MyFitnessPal', emoji: '🥗', category: 'Health', suggestedSpecies: 'bamboo' },
  { name: 'Headspace', emoji: '🧘', category: 'Health', suggestedSpecies: 'willow' },
  { name: 'Calm', emoji: '🌊', category: 'Health', suggestedSpecies: 'willow' },
  { name: 'Nike Run Club', emoji: '👟', category: 'Health', suggestedSpecies: 'palm' },
  // Entertainment
  { name: 'YouTube', emoji: '▶️', category: 'Entertainment', suggestedSpecies: 'cherry' },
  { name: 'Netflix', emoji: '🎬', category: 'Entertainment', suggestedSpecies: 'maple' },
  { name: 'Spotify', emoji: '🎧', category: 'Entertainment', suggestedSpecies: 'birch' },
  { name: 'Twitch', emoji: '🟣', category: 'Entertainment', suggestedSpecies: 'maple' },
  { name: 'Apple Music', emoji: '🎶', category: 'Entertainment', suggestedSpecies: 'cherry' },
  { name: 'Disney+', emoji: '✨', category: 'Entertainment', suggestedSpecies: 'willow' },
  { name: 'Kindle', emoji: '📖', category: 'Entertainment', suggestedSpecies: 'oak' },
  { name: 'Podcasts', emoji: '🎙️', category: 'Entertainment', suggestedSpecies: 'pine' },
  // Other
  { name: 'Safari', emoji: '🧭', category: 'Other', suggestedSpecies: 'birch' },
  { name: 'Chrome', emoji: '🌐', category: 'Other', suggestedSpecies: 'oak' },
  { name: 'Maps', emoji: '🗺️', category: 'Other', suggestedSpecies: 'pine' },
  { name: 'Camera', emoji: '📷', category: 'Other', suggestedSpecies: 'cherry' },
];

const CATEGORIES = ['All', 'Productivity', 'Social', 'Games', 'Education', 'Health', 'Entertainment', 'Other'];

const TREE_SPECIES: { species: TreeSpecies; name: string; emoji: string }[] = [
  { species: 'oak', name: 'Oak', emoji: '🌳' },
  { species: 'cherry', name: 'Cherry', emoji: '🌸' },
  { species: 'pine', name: 'Pine', emoji: '🌲' },
  { species: 'maple', name: 'Maple', emoji: '🍁' },
  { species: 'willow', name: 'Willow', emoji: '🌿' },
  { species: 'bamboo', name: 'Bamboo', emoji: '🎋' },
  { species: 'palm', name: 'Palm', emoji: '🌴' },
  { species: 'birch', name: 'Birch', emoji: '🌾' },
];

interface AppPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelectApp: (app: { name: string; emoji: string; color: string; species: TreeSpecies }) => void;
}

export function AppPicker({ visible, onClose, onSelectApp }: AppPickerProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedApp, setSelectedApp] = useState<PresetApp | null>(null);
  const [customName, setCustomName] = useState('');
  const [customEmoji, setCustomEmoji] = useState('📱');
  const [showCustom, setShowCustom] = useState(false);

  const filteredApps = useMemo(() => {
    let apps = PRESET_APPS;
    if (selectedCategory !== 'All') {
      apps = apps.filter((a) => a.category === selectedCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      apps = apps.filter((a) => a.name.toLowerCase().includes(q));
    }
    return apps;
  }, [search, selectedCategory]);

  const handleSelectPreset = (app: PresetApp) => {
    lightTap();
    setSelectedApp(app);
  };

  const handleConfirmSpecies = (species: TreeSpecies) => {
    if (selectedApp) {
      onSelectApp({
        name: selectedApp.name,
        emoji: selectedApp.emoji,
        color: COLORS.primaryGreen,
        species,
      });
    } else if (showCustom && customName.trim()) {
      onSelectApp({
        name: customName.trim(),
        emoji: customEmoji,
        color: COLORS.primaryGreen,
        species,
      });
    }
    resetAndClose();
  };

  const resetAndClose = () => {
    setSearch('');
    setSelectedCategory('All');
    setSelectedApp(null);
    setCustomName('');
    setShowCustom(false);
    onClose();
  };

  const renderSpeciesPicker = () => (
    <View style={styles.speciesSection}>
      <Text style={styles.sectionTitle}>
        Choose a tree for {selectedApp?.name ?? customName}
      </Text>
      <View style={styles.speciesGrid}>
        {TREE_SPECIES.map((t) => (
          <TouchableOpacity
            key={t.species}
            style={styles.speciesItem}
            onPress={() => handleConfirmSpecies(t.species)}
            activeOpacity={0.7}
          >
            <Text style={styles.speciesEmoji}>{t.emoji}</Text>
            <Text style={styles.speciesName}>{t.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity
        onPress={() => { setSelectedApp(null); setShowCustom(false); }}
        style={styles.backButton}
      >
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>
    </View>
  );

  const renderAppList = () => (
    <>
      <TextInput
        style={styles.searchInput}
        placeholder="Search apps..."
        value={search}
        onChangeText={setSearch}
        placeholderTextColor={COLORS.gray400}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryRow}
        contentContainerStyle={styles.categoryContent}
      >
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[
              styles.categoryChip,
              selectedCategory === cat && styles.categoryChipActive,
            ]}
            onPress={() => { setSelectedCategory(cat); lightTap(); }}
          >
            <Text
              style={[
                styles.categoryText,
                selectedCategory === cat && styles.categoryTextActive,
              ]}
            >
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <FlatList
        data={filteredApps}
        keyExtractor={(item) => item.name}
        style={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.appRow}
            onPress={() => handleSelectPreset(item)}
            activeOpacity={0.6}
          >
            <Text style={styles.appEmoji}>{item.emoji}</Text>
            <View style={styles.appInfo}>
              <Text style={styles.appName}>{item.name}</Text>
              <Text style={styles.appCategory}>{item.category}</Text>
            </View>
          </TouchableOpacity>
        )}
        ListFooterComponent={
          <TouchableOpacity
            style={styles.customRow}
            onPress={() => setShowCustom(true)}
          >
            <Text style={styles.appEmoji}>+</Text>
            <Text style={styles.customText}>Add Custom App</Text>
          </TouchableOpacity>
        }
      />
    </>
  );

  const renderCustomInput = () => (
    <View style={styles.customSection}>
      <Text style={styles.sectionTitle}>Add Custom App</Text>
      <View style={styles.customEmojiRow}>
        {['📱', '💻', '🎮', '📚', '🎨', '🛠️', '🔬', '📐'].map((e) => (
          <TouchableOpacity
            key={e}
            style={[
              styles.emojiOption,
              customEmoji === e && styles.emojiOptionSelected,
            ]}
            onPress={() => setCustomEmoji(e)}
          >
            <Text style={styles.emojiText}>{e}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TextInput
        style={styles.searchInput}
        placeholder="App name"
        value={customName}
        onChangeText={setCustomName}
        placeholderTextColor={COLORS.gray400}
      />
      {customName.trim() ? (
        <View style={styles.speciesGrid}>
          {TREE_SPECIES.map((t) => (
            <TouchableOpacity
              key={t.species}
              style={styles.speciesItem}
              onPress={() => handleConfirmSpecies(t.species)}
              activeOpacity={0.7}
            >
              <Text style={styles.speciesEmoji}>{t.emoji}</Text>
              <Text style={styles.speciesName}>{t.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
      <TouchableOpacity
        onPress={() => setShowCustom(false)}
        style={styles.backButton}
      >
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {selectedApp ? 'Pick a Tree' : showCustom ? 'Custom App' : 'Add App'}
          </Text>
          <Pressable onPress={resetAndClose} hitSlop={8}>
            <Text style={styles.closeButton}>Cancel</Text>
          </Pressable>
        </View>
        {selectedApp
          ? renderSpeciesPicker()
          : showCustom
          ? renderCustomInput()
          : renderAppList()}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    paddingTop: SPACING.xl,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200,
    backgroundColor: COLORS.white,
  },
  title: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.darkForest,
  },
  closeButton: {
    fontSize: FONT_SIZE.md,
    color: COLORS.primaryGreen,
    fontWeight: '600',
  },
  searchInput: {
    margin: SPACING.md,
    padding: SPACING.sm + 4,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    fontSize: FONT_SIZE.md,
    color: COLORS.gray800,
    borderWidth: 1,
    borderColor: COLORS.gray200,
  },
  categoryRow: {
    maxHeight: 44,
    marginBottom: SPACING.sm,
  },
  categoryContent: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  categoryChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    marginRight: SPACING.sm,
  },
  categoryChipActive: {
    backgroundColor: COLORS.primaryGreen,
    borderColor: COLORS.primaryGreen,
  },
  categoryText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.gray600,
    fontWeight: '500',
  },
  categoryTextActive: {
    color: COLORS.white,
  },
  list: {
    flex: 1,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.md,
    marginBottom: 1,
    borderRadius: 12,
    marginTop: SPACING.xs,
  },
  appEmoji: {
    fontSize: 28,
    marginRight: SPACING.sm + 4,
  },
  appInfo: {
    flex: 1,
  },
  appName: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.gray800,
  },
  appCategory: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.gray400,
    marginTop: 2,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    marginBottom: SPACING.xxl,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.gray400,
  },
  customText: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.gray600,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.darkForest,
    textAlign: 'center',
    marginVertical: SPACING.lg,
  },
  speciesSection: {
    flex: 1,
    padding: SPACING.md,
  },
  speciesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
  },
  speciesItem: {
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    width: 90,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  speciesEmoji: {
    fontSize: 32,
    marginBottom: SPACING.xs,
  },
  speciesName: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.gray800,
  },
  backButton: {
    alignSelf: 'center',
    marginTop: SPACING.lg,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  backText: {
    fontSize: FONT_SIZE.md,
    color: COLORS.primaryGreen,
    fontWeight: '600',
  },
  customSection: {
    flex: 1,
    padding: SPACING.md,
  },
  customEmojiRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
    flexWrap: 'wrap',
  },
  emojiOption: {
    padding: SPACING.sm,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  emojiOptionSelected: {
    borderColor: COLORS.primaryGreen,
    backgroundColor: COLORS.lightGreen,
  },
  emojiText: {
    fontSize: 24,
  },
});
