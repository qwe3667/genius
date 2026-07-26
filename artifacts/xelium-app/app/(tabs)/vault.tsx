import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  ActivityIndicator, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/auth';
import { getTheoriesByUser, getStoriesByUser, type FirebaseTheory, type FirebaseStory } from '@/lib/firebase-queries';
import colors from '@/constants/colors';

const C = colors.light;

export default function VaultScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [tab, setTab] = useState<'theories' | 'stories'>('theories');

  const { data: theories = [], isLoading: loadingT } = useQuery({
    queryKey: ['theories', user?.userId],
    queryFn: () => getTheoriesByUser(user!.userId),
    enabled: !!user,
    retry: false,
  });

  const { data: stories = [], isLoading: loadingS } = useQuery({
    queryKey: ['stories', user?.userId],
    queryFn: () => getStoriesByUser(user!.userId),
    enabled: !!user,
    retry: false,
  });

  const isLoading = loadingT || loadingS;
  const TAB_BOTTOM = Platform.OS === 'web' ? 84 : 60 + insets.bottom;

  return (
    <View style={{ flex: 1, backgroundColor: C.background }}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 12) }]}>
        <Text style={styles.title}>Vault</Text>
        <Text style={styles.subtitle}>Your archive of intellectual work.</Text>

        {/* Tab switcher */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'theories' && styles.tabBtnActive]}
            onPress={() => setTab('theories')}
            activeOpacity={0.8}
          >
            <Feather name="book-open" size={14} color={tab === 'theories' ? C.primaryForeground : C.mutedForeground} />
            <Text style={[styles.tabText, tab === 'theories' && styles.tabTextActive]}>
              Theories ({theories.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'stories' && styles.tabBtnActive]}
            onPress={() => setTab('stories')}
            activeOpacity={0.8}
          >
            <Feather name="feather" size={14} color={tab === 'stories' ? C.primaryForeground : C.mutedForeground} />
            <Text style={[styles.tabText, tab === 'stories' && styles.tabTextActive]}>
              Stories ({stories.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {isLoading && (
        <View style={styles.centered}>
          <ActivityIndicator color={C.primary} />
        </View>
      )}

      {tab === 'theories' && !isLoading && (
        <FlatList
          data={theories}
          keyExtractor={(item) => item.id ?? item.createdAt}
          contentContainerStyle={[styles.list, { paddingBottom: TAB_BOTTOM + 24 }]}
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <Feather name="book" size={44} color={C.border} strokeWidth={1} />
              <Text style={styles.emptyTitle}>No theories yet</Text>
              <Text style={styles.emptyText}>Debate a theory in the Theory Chamber to save it here.</Text>
            </View>
          )}
          renderItem={({ item }: { item: FirebaseTheory }) => (
            <View style={styles.card}>
              {item.subject && (
                <View style={styles.subjectPill}>
                  <Text style={styles.subjectText}>{item.subject}</Text>
                </View>
              )}
              <Text style={styles.cardTitle} numberOfLines={3}>{item.theory}</Text>
              {item.rating && (
                <View style={styles.cardRating}>
                  <View style={styles.scoreBox}>
                    <Text style={[styles.scoreNum, { color: C.primary }]}>{item.rating.score}</Text>
                    <Text style={styles.scoreLabel}>Score</Text>
                  </View>
                  <View style={styles.miniMetrics}>
                    <MiniMetric label="Orig" value={item.rating.originality} />
                    <MiniMetric label="Depth" value={item.rating.depth} />
                    <MiniMetric label="Pot." value={item.rating.potential} />
                    {item.rating.isGeniusLevel && (
                      <View style={styles.geniusMini}>
                        <Text style={styles.geniusMiniText}>✦ Genius</Text>
                      </View>
                    )}
                  </View>
                </View>
              )}
              {item.conclusion && (
                <Text style={styles.conclusion} numberOfLines={2}>{item.conclusion}</Text>
              )}
              <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
            </View>
          )}
        />
      )}

      {tab === 'stories' && !isLoading && (
        <FlatList
          data={stories}
          keyExtractor={(item) => item.id ?? item.createdAt}
          contentContainerStyle={[styles.list, { paddingBottom: TAB_BOTTOM + 24 }]}
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <Feather name="feather" size={44} color={C.border} strokeWidth={1} />
              <Text style={styles.emptyTitle}>No stories yet</Text>
              <Text style={styles.emptyText}>Write your first story in the Stories tab.</Text>
            </View>
          )}
          renderItem={({ item }: { item: FirebaseStory }) => (
            <View style={styles.card}>
              <View style={styles.cardTopRow}>
                <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                <View style={[styles.statusPill, { backgroundColor: item.completed ? '#E8F5E9' : '#FFF8E1' }]}>
                  <Text style={[styles.statusPillText, { color: item.completed ? '#388E3C' : '#F57C00' }]}>
                    {item.completed ? 'Complete' : 'Draft'}
                  </Text>
                </View>
              </View>
              <Text style={styles.storyPreview} numberOfLines={3}>{item.content}</Text>
              {item.rating && (
                <View style={styles.cardRating}>
                  <View style={styles.scoreBox}>
                    <Text style={[styles.scoreNum, { color: C.secondary }]}>{item.rating.score}</Text>
                    <Text style={styles.scoreLabel}>Score</Text>
                  </View>
                  <View style={styles.miniMetrics}>
                    <MiniMetric label="Creat." value={item.rating.creativity} />
                    <MiniMetric label="Narr." value={item.rating.narrative} />
                    <MiniMetric label="Orig." value={item.rating.originality} />
                    {item.rating.isGeniusLevel && (
                      <View style={[styles.geniusMini, { backgroundColor: C.secondary + '18' }]}>
                        <Text style={[styles.geniusMiniText, { color: C.secondary }]}>✦ Genius</Text>
                      </View>
                    )}
                  </View>
                </View>
              )}
              <Text style={styles.date}>{new Date(item.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

function MiniMetric({ label, value }: { label: string; value: number }) {
  return (
    <View style={miniStyles.container}>
      <Text style={miniStyles.value}>{value}</Text>
      <Text style={miniStyles.label}>{label}</Text>
    </View>
  );
}

const miniStyles = StyleSheet.create({
  container: { alignItems: 'center' },
  value: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 15, color: C.foreground },
  label: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 10, color: C.mutedForeground },
});

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 0, gap: 4 },
  title: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 28, color: C.foreground },
  subtitle: { fontFamily: 'CormorantGaramond_400Regular_Italic', fontSize: 15, color: C.mutedForeground },
  tabRow: { flexDirection: 'row', gap: 10, marginTop: 16, marginBottom: 4 },
  tabBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, borderColor: C.border, backgroundColor: C.card,
  },
  tabBtnActive: { backgroundColor: C.primary, borderColor: C.primary },
  tabText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 14, color: C.mutedForeground },
  tabTextActive: { color: C.primaryForeground },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 20, gap: 12 },
  emptyContainer: { alignItems: 'center', gap: 12, paddingVertical: 48, paddingHorizontal: 32 },
  emptyTitle: { fontFamily: 'PlayfairDisplay_400Regular', fontSize: 20, color: C.foreground, textAlign: 'center' },
  emptyText: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 15, color: C.mutedForeground, textAlign: 'center', lineHeight: 22 },
  card: { backgroundColor: C.card, borderRadius: 8, padding: 14, gap: 8, borderWidth: 1, borderColor: C.border },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  subjectPill: { alignSelf: 'flex-start', backgroundColor: C.primary + '1A', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  subjectText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 12, color: C.primary },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  statusPillText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 11 },
  cardTitle: { fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 16, color: C.foreground, lineHeight: 22, flex: 1 },
  storyPreview: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 14, color: C.mutedForeground, lineHeight: 20 },
  cardRating: { flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 10 },
  scoreBox: { alignItems: 'center' },
  scoreNum: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 28, lineHeight: 30 },
  scoreLabel: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 11, color: C.mutedForeground },
  miniMetrics: { flex: 1, flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  geniusMini: { backgroundColor: '#F5E6A0', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  geniusMiniText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 11, color: '#8B6914' },
  conclusion: { fontFamily: 'CormorantGaramond_400Regular_Italic', fontSize: 13, color: C.mutedForeground, lineHeight: 19 },
  date: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 12, color: C.mutedForeground },
});
