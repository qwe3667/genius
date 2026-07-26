import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/auth';
import { useGenerateReport } from '@workspace/api-client-react';
import { getReport, getProfile, saveReport, getTheoriesByUser, getStoriesByUser } from '@/lib/firebase-queries';
import colors from '@/constants/colors';

const C = colors.light;

const LEVEL_COLORS: Record<string, string> = {
  Developing: '#9B9B9B',
  Competent: '#6B8E6B',
  Advanced: '#6B7A8E',
  Exceptional: '#8E6B7A',
  Genius: C.primary,
  'Super Genius': '#B8860B',
};

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);

  const generateMutation = useGenerateReport();

  const { data: profile } = useQuery({
    queryKey: ['profile', user?.userId],
    queryFn: () => getProfile(user!.userId),
    enabled: !!user,
    retry: false,
  });

  const { data: report } = useQuery({
    queryKey: ['report', user?.userId],
    queryFn: () => getReport(user!.userId),
    enabled: !!user,
    retry: false,
  });

  const { data: theories = [] } = useQuery({
    queryKey: ['theories', user?.userId],
    queryFn: () => getTheoriesByUser(user!.userId),
    enabled: !!user,
    retry: false,
  });

  const { data: stories = [] } = useQuery({
    queryKey: ['stories', user?.userId],
    queryFn: () => getStoriesByUser(user!.userId),
    enabled: !!user,
    retry: false,
  });

  const handleGenerate = async () => {
    if (!user) return;
    setGenerating(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const theoryInputs = theories
      .filter(t => t.rating)
      .map(t => ({ theory: t.theory, rating: t.rating }));
    const storyInputs = stories
      .filter(s => s.rating)
      .map(s => ({ title: s.title, rating: s.rating }));

    generateMutation.mutate(
      {
        data: {
          userId: user.userId,
          displayName: user.displayName,
          theories: theoryInputs,
          stories: storyInputs,
          streak: profile?.streak ?? 0,
          totalDays: profile?.totalDays ?? 0,
        },
      },
      {
        onSuccess: async (data) => {
          await saveReport(user.userId, data);
          queryClient.invalidateQueries({ queryKey: ['report', user.userId] });
          setGenerating(false);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
        onError: () => setGenerating(false),
      }
    );
  };

  const initials = user?.displayName
    ? user.displayName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  const TAB_BOTTOM = Platform.OS === 'web' ? 84 : 60 + insets.bottom;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.background }}
      contentContainerStyle={[styles.container, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 12), paddingBottom: TAB_BOTTOM + 24 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Avatar + Name */}
      <View style={styles.avatarSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.displayName}>{user?.displayName}</Text>
        <Text style={styles.username}>@{user?.username}</Text>
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <StatCard icon="zap" label="Day Streak" value={profile?.streak ?? 0} />
        <View style={styles.statsDivider} />
        <StatCard icon="calendar" label="Total Days" value={profile?.totalDays ?? 0} />
        <View style={styles.statsDivider} />
        <StatCard icon="book-open" label="Theories" value={theories.length} />
        <View style={styles.statsDivider} />
        <StatCard icon="feather" label="Stories" value={stories.length} />
      </View>

      {/* Intelligence Report */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Intelligence Report</Text>

        {!report && !generating && (
          <View style={styles.noReport}>
            <Feather name="cpu" size={36} color={C.border} strokeWidth={1} />
            <Text style={styles.noReportText}>
              Complete at least one theory debate or story rating before generating your report.
            </Text>
            <TouchableOpacity
              style={[styles.genBtn, (theories.length + stories.length) === 0 && styles.genBtnDisabled]}
              onPress={handleGenerate}
              disabled={(theories.length + stories.length) === 0}
              activeOpacity={0.8}
            >
              <Text style={styles.genBtnText}>Generate My Report</Text>
            </TouchableOpacity>
          </View>
        )}

        {generating && (
          <View style={styles.generatingCard}>
            <ActivityIndicator color={C.primary} />
            <Text style={styles.generatingText}>Analysing your intellectual profile…</Text>
          </View>
        )}

        {report && !generating && (
          <View style={styles.reportCard}>
            <View style={styles.reportTop}>
              <View>
                <Text style={styles.iqNumber}>{report.iqEstimate}</Text>
                <Text style={styles.iqLabel}>IQ Estimate</Text>
              </View>
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                <View style={[styles.levelBadge, { backgroundColor: (LEVEL_COLORS[report.intellectualLevel] ?? C.primary) + '22' }]}>
                  <Text style={[styles.levelText, { color: LEVEL_COLORS[report.intellectualLevel] ?? C.primary }]}>
                    {report.intellectualLevel}
                  </Text>
                </View>
                {report.isSuperGenius && (
                  <View style={styles.superGeniusBadge}>
                    <Text style={styles.superGeniusText}>✦ Super Genius</Text>
                  </View>
                )}
              </View>
            </View>

            <Text style={styles.reportSummary}>{report.summary}</Text>

            <View style={styles.reportMetrics}>
              <MetricBar label="Analytical" value={report.analyticalStrength} color={C.primary} />
              <MetricBar label="Creative" value={report.creativeStrength} color={C.secondary} />
              <MetricBar label="Consistency" value={report.consistencyScore} color="#6B8E6B" />
            </View>

            {report.achievements?.length > 0 && (
              <View style={styles.achievements}>
                <Text style={styles.achievementsLabel}>Achievements</Text>
                {report.achievements.map((a: string, i: number) => (
                  <View key={i} style={styles.achievementRow}>
                    <Text style={styles.achievementBullet}>✦</Text>
                    <Text style={styles.achievementText}>{a}</Text>
                  </View>
                ))}
              </View>
            )}

            <TouchableOpacity style={styles.regenBtn} onPress={handleGenerate} activeOpacity={0.8}>
              <Feather name="refresh-cw" size={14} color={C.mutedForeground} />
              <Text style={styles.regenText}>Regenerate Report</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Sign out */}
      <TouchableOpacity style={styles.signOut} onPress={logout} activeOpacity={0.8}>
        <Feather name="log-out" size={16} color={C.destructive} />
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function StatCard({ icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <View style={statStyles.container}>
      <Feather name={icon} size={16} color={C.primary} strokeWidth={1.5} />
      <Text style={statStyles.value}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

function MetricBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={metricStyles.row}>
      <Text style={metricStyles.label}>{label}</Text>
      <View style={metricStyles.track}>
        <View style={[metricStyles.fill, { width: `${(value / 10) * 100}%` as any, backgroundColor: color }]} />
      </View>
      <Text style={metricStyles.value}>{value}/10</Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', gap: 4 },
  value: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, color: C.foreground },
  label: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 11, color: C.mutedForeground, textAlign: 'center' },
});

const metricStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 13, color: C.mutedForeground, width: 90 },
  track: { flex: 1, height: 5, backgroundColor: C.muted, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  value: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 13, color: C.foreground, width: 36, textAlign: 'right' },
});

const styles = StyleSheet.create({
  container: { padding: 20, gap: 20 },
  avatarSection: { alignItems: 'center', gap: 8 },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: C.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 28, color: C.primaryForeground },
  displayName: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 24, color: C.foreground },
  username: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 15, color: C.mutedForeground },
  statsRow: {
    flexDirection: 'row', backgroundColor: C.card,
    borderRadius: 8, padding: 16, borderWidth: 1, borderColor: C.border,
  },
  statsDivider: { width: 1, backgroundColor: C.border },
  section: { gap: 12 },
  sectionTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 20, color: C.foreground },
  noReport: { backgroundColor: C.card, borderRadius: 8, padding: 20, alignItems: 'center', gap: 12, borderWidth: 1, borderColor: C.border },
  noReportText: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 15, color: C.mutedForeground, textAlign: 'center', lineHeight: 22 },
  genBtn: { backgroundColor: C.primary, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8 },
  genBtnDisabled: { opacity: 0.5 },
  genBtnText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 16, color: C.primaryForeground },
  generatingCard: { backgroundColor: C.card, borderRadius: 8, padding: 20, alignItems: 'center', gap: 12, borderWidth: 1, borderColor: C.border },
  generatingText: { fontFamily: 'CormorantGaramond_400Regular_Italic', fontSize: 15, color: C.mutedForeground },
  reportCard: { backgroundColor: C.card, borderRadius: 8, padding: 16, gap: 14, borderWidth: 1, borderColor: C.border },
  reportTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  iqNumber: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 48, color: C.primary, lineHeight: 52 },
  iqLabel: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 13, color: C.mutedForeground },
  levelBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  levelText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 14 },
  superGeniusBadge: { backgroundColor: '#FFF9C4', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, marginTop: 6 },
  superGeniusText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 12, color: '#8B6914' },
  reportSummary: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 15, color: C.foreground, lineHeight: 23 },
  reportMetrics: { gap: 10 },
  achievements: { gap: 6 },
  achievementsLabel: { fontFamily: 'PlayfairDisplay_400Regular_Italic', fontSize: 14, color: C.mutedForeground, marginBottom: 2 },
  achievementRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  achievementBullet: { color: C.primary, fontSize: 10, marginTop: 4 },
  achievementText: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 14, color: C.foreground, flex: 1, lineHeight: 20 },
  regenBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', paddingVertical: 6 },
  regenText: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 13, color: C.mutedForeground },
  signOut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12 },
  signOutText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 15, color: C.destructive },
});
