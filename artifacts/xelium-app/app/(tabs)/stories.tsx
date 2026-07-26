import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  FlatList, ActivityIndicator, Modal, Platform, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/auth';
import { useRateStory } from '@workspace/api-client-react';
import { getStoriesByUser, saveStory, updateStory, type FirebaseStory } from '@/lib/firebase-queries';
import colors from '@/constants/colors';

const C = colors.light;

export default function StoriesScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editStory, setEditStory] = useState<FirebaseStory | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [ratingFor, setRatingFor] = useState<string | null>(null);
  const [storyRatings, setStoryRatings] = useState<Record<string, any>>({});

  const rateMutation = useRateStory();

  const { data: stories = [], isLoading } = useQuery({
    queryKey: ['stories', user?.userId],
    queryFn: () => getStoriesByUser(user!.userId),
    enabled: !!user,
    retry: false,
  });

  const openNew = () => {
    setEditStory(null);
    setTitle('');
    setContent('');
    setEditorOpen(true);
  };

  const openEdit = (story: FirebaseStory) => {
    setEditStory(story);
    setTitle(story.title);
    setContent(story.content);
    setEditorOpen(true);
  };

  const handleSave = async (complete = false) => {
    if (!user || !title.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const now = new Date().toISOString();
    if (editStory?.id) {
      await updateStory(editStory.id, {
        title: title.trim(),
        content,
        completed: complete,
        updatedAt: now,
      });
    } else {
      await saveStory({
        userId: user.userId,
        title: title.trim(),
        content,
        completed: complete,
        createdAt: now,
        updatedAt: now,
      });
    }
    queryClient.invalidateQueries({ queryKey: ['stories', user.userId] });
    setEditorOpen(false);
  };

  const handleRate = (story: FirebaseStory) => {
    if (!user || !story.id) return;
    setRatingFor(story.id);
    rateMutation.mutate(
      { data: { userId: user.userId, storyId: story.id!, title: story.title, content: story.content } },
      {
        onSuccess: async (rating) => {
          setStoryRatings(prev => ({ ...prev, [story.id!]: rating }));
          await updateStory(story.id!, { rating, updatedAt: new Date().toISOString() });
          queryClient.invalidateQueries({ queryKey: ['stories', user.userId] });
          setRatingFor(null);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
        onError: () => setRatingFor(null),
      }
    );
  };

  const TAB_BOTTOM = Platform.OS === 'web' ? 84 : 60 + insets.bottom;

  return (
    <View style={{ flex: 1, backgroundColor: C.background }}>
      {/* Header */}
      <View style={[styles.screenHeader, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 12) }]}>
        <View>
          <Text style={styles.title}>Stories</Text>
          <Text style={styles.subtitle}>Write, revise, and have your work assessed.</Text>
        </View>
        <TouchableOpacity style={styles.newBtn} onPress={openNew} activeOpacity={0.8}>
          <Feather name="plus" size={20} color={C.primaryForeground} />
        </TouchableOpacity>
      </View>

      {isLoading && (
        <View style={styles.centered}>
          <ActivityIndicator color={C.primary} />
        </View>
      )}

      {!isLoading && stories.length === 0 && (
        <View style={styles.centered}>
          <Feather name="feather" size={48} color={C.border} strokeWidth={1} />
          <Text style={styles.emptyTitle}>No stories yet</Text>
          <Text style={styles.emptySubtitle}>Tap + to begin your first chronicle.</Text>
        </View>
      )}

      <FlatList
        data={stories}
        keyExtractor={(item) => item.id ?? item.createdAt}
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: TAB_BOTTOM + 24 }}
        renderItem={({ item }) => {
          const rating = item.rating ?? storyRatings[item.id ?? ''];
          const isRating = ratingFor === item.id;
          return (
            <View style={styles.storyCard}>
              <View style={styles.storyTop}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.storyTitle}>{item.title}</Text>
                  <Text style={styles.storySummary} numberOfLines={2}>{item.content}</Text>
                  <View style={styles.storyMeta}>
                    <View style={[styles.statusDot, { backgroundColor: item.completed ? '#4CAF50' : '#FF9800' }]} />
                    <Text style={styles.statusText}>{item.completed ? 'Complete' : 'Draft'}</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => openEdit(item)} style={styles.editBtn}>
                  <Feather name="edit-3" size={16} color={C.mutedForeground} />
                </TouchableOpacity>
              </View>

              {rating && (
                <View style={styles.ratingRow}>
                  <ScoreChip label="Score" value={rating.score} large />
                  <ScoreChip label="Creativity" value={rating.creativity} />
                  <ScoreChip label="Narrative" value={rating.narrative} />
                  <ScoreChip label="Originality" value={rating.originality} />
                </View>
              )}

              {item.completed && !rating && (
                <TouchableOpacity
                  style={[styles.rateBtn, isRating && styles.rateBtnDisabled]}
                  onPress={() => handleRate(item)}
                  disabled={isRating}
                  activeOpacity={0.8}
                >
                  {isRating
                    ? <ActivityIndicator color={C.secondaryForeground} size="small" />
                    : (
                      <View style={styles.rateBtnInner}>
                        <Feather name="star" size={14} color={C.secondaryForeground} />
                        <Text style={styles.rateBtnText}>Rate Story</Text>
                      </View>
                    )
                  }
                </TouchableOpacity>
              )}
            </View>
          );
        }}
      />

      {/* Editor Modal */}
      <Modal visible={editorOpen} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.modal, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setEditorOpen(false)} style={styles.modalClose}>
                <Feather name="x" size={22} color={C.foreground} />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>{editStory ? 'Continue Story' : 'New Story'}</Text>
              <View style={{ width: 40 }} />
            </View>

            <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
              <View style={{ padding: 20, gap: 14 }}>
                <TextInput
                  style={styles.titleInput}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Story title…"
                  placeholderTextColor={C.mutedForeground}
                  maxLength={120}
                />
                <TextInput
                  style={styles.contentInput}
                  value={content}
                  onChangeText={setContent}
                  placeholder="Begin your chronicle here…"
                  placeholderTextColor={C.mutedForeground}
                  multiline
                  textAlignVertical="top"
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.draftBtn} onPress={() => handleSave(false)} activeOpacity={0.8}>
                <Text style={styles.draftBtnText}>Save Draft</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.completeBtn} onPress={() => handleSave(true)} activeOpacity={0.8}>
                <Text style={styles.completeBtnText}>Mark Complete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function ScoreChip({ label, value, large }: { label: string; value: number; large?: boolean }) {
  return (
    <View style={chipStyles.container}>
      <Text style={[chipStyles.value, large && chipStyles.valueLarge]}>{value}{large ? '' : '/10'}</Text>
      <Text style={chipStyles.label}>{label}</Text>
    </View>
  );
}

const chipStyles = StyleSheet.create({
  container: { alignItems: 'center', flex: 1 },
  value: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 16, color: C.secondary },
  valueLarge: { fontSize: 22 },
  label: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 10, color: C.mutedForeground, marginTop: 1 },
});

const styles = StyleSheet.create({
  screenHeader: {
    flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 8, gap: 12,
  },
  title: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 28, color: C.foreground },
  subtitle: { fontFamily: 'CormorantGaramond_400Regular_Italic', fontSize: 15, color: C.mutedForeground, marginTop: 2 },
  newBtn: { backgroundColor: C.secondary, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 32 },
  emptyTitle: { fontFamily: 'PlayfairDisplay_400Regular', fontSize: 20, color: C.foreground, textAlign: 'center' },
  emptySubtitle: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 15, color: C.mutedForeground, textAlign: 'center' },
  storyCard: { backgroundColor: C.card, borderRadius: 8, padding: 14, gap: 12, borderWidth: 1, borderColor: C.border },
  storyTop: { flexDirection: 'row', gap: 10 },
  storyTitle: { fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 17, color: C.foreground },
  storySummary: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 14, color: C.mutedForeground, lineHeight: 20 },
  storyMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 12, color: C.mutedForeground },
  editBtn: { padding: 4 },
  ratingRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.border, paddingTop: 10 },
  rateBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: C.secondary, paddingVertical: 10, borderRadius: 8 },
  rateBtnDisabled: { opacity: 0.6 },
  rateBtnInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rateBtnText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 15, color: C.secondaryForeground },
  modal: { flex: 1, backgroundColor: C.background },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1, borderColor: C.border },
  modalClose: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  modalTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 20, color: C.foreground },
  titleInput: {
    borderWidth: 1, borderColor: C.border, borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 12,
    fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 18,
    color: C.foreground, backgroundColor: C.card,
  },
  contentInput: {
    borderWidth: 1, borderColor: C.border, borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 12, minHeight: 300,
    fontFamily: 'CormorantGaramond_400Regular', fontSize: 16,
    color: C.foreground, backgroundColor: C.card, lineHeight: 26,
  },
  modalActions: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingTop: 12 },
  draftBtn: { flex: 1, paddingVertical: 14, borderRadius: 8, borderWidth: 1, borderColor: C.border, alignItems: 'center' },
  draftBtnText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 16, color: C.foreground },
  completeBtn: { flex: 1, paddingVertical: 14, borderRadius: 8, backgroundColor: C.secondary, alignItems: 'center' },
  completeBtnText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 16, color: C.secondaryForeground },
});
