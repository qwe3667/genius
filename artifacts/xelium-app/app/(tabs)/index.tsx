import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/contexts/auth';
import { useDebateTheory } from '@workspace/api-client-react';
import { saveTheory } from '@/lib/firebase-queries';
import colors from '@/constants/colors';

const C = colors.light;

const SUBJECTS = ['Philosophy', 'Science', 'History', 'Technology', 'Art', 'Mathematics', 'Psychology'];

interface DebateMessage {
  role: 'defender' | 'attacker';
  content: string;
  round: number;
}

interface DebateResult {
  messages: DebateMessage[];
  conclusion: string;
  rating: {
    score: number;
    originality: number;
    depth: number;
    potential: number;
    verdict: string;
    isGeniusLevel: boolean;
  };
  theory: string;
  subject?: string;
  debateId: string;
  createdAt: string;
}

export default function TheoryScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [theory, setTheory] = useState('');
  const [subject, setSubject] = useState<string | null>(null);
  const [result, setResult] = useState<DebateResult | null>(null);
  const [saved, setSaved] = useState(false);

  const debateMutation = useDebateTheory();

  const handleDebate = () => {
    if (!theory.trim() || !user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setResult(null);
    setSaved(false);
    debateMutation.mutate(
      { data: { userId: user.userId, theory: theory.trim(), subject: subject ?? undefined } },
      {
        onSuccess: (data) => {
          setResult(data as any);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      }
    );
  };

  const handleSave = async () => {
    if (!result || !user) return;
    try {
      await saveTheory({
        userId: user.userId,
        theory: result.theory,
        subject: result.subject,
        messages: result.messages,
        conclusion: result.conclusion,
        rating: result.rating,
        createdAt: result.createdAt,
      });
      setSaved(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
  };

  const TAB_BOTTOM = Platform.OS === 'web' ? 84 : 60 + insets.bottom;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.background }}
      contentContainerStyle={[styles.container, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 12), paddingBottom: TAB_BOTTOM + 24 }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Theory Chamber</Text>
        <Text style={styles.subtitle}>Submit your hypothesis. Let the debate begin.</Text>
      </View>

      {/* Subject pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillsRow} contentContainerStyle={{ gap: 8, paddingRight: 8 }}>
        {SUBJECTS.map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.pill, subject === s && styles.pillActive]}
            onPress={() => setSubject(prev => prev === s ? null : s)}
            activeOpacity={0.75}
          >
            <Text style={[styles.pillText, subject === s && styles.pillTextActive]}>{s}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Theory input */}
      <TextInput
        style={styles.input}
        value={theory}
        onChangeText={setTheory}
        placeholder="What if consciousness is a fundamental property of matter, not an emergent one?"
        placeholderTextColor={C.mutedForeground}
        multiline
        textAlignVertical="top"
        maxLength={1000}
      />
      <Text style={styles.charCount}>{theory.length}/1000</Text>

      {/* Submit */}
      <TouchableOpacity
        style={[styles.btn, (!theory.trim() || debateMutation.isPending) && styles.btnDisabled]}
        onPress={handleDebate}
        disabled={!theory.trim() || debateMutation.isPending}
        activeOpacity={0.8}
      >
        {debateMutation.isPending
          ? <ActivityIndicator color={C.primaryForeground} />
          : (
            <View style={styles.btnInner}>
              <Feather name="zap" size={18} color={C.primaryForeground} />
              <Text style={styles.btnText}>Begin Debate</Text>
            </View>
          )
        }
      </TouchableOpacity>

      {debateMutation.isPending && (
        <Text style={styles.loadingMsg}>The council is deliberating…</Text>
      )}

      {debateMutation.isError && (
        <Text style={styles.errorMsg}>The debate could not be held. Check your connection.</Text>
      )}

      {/* Results */}
      {result && (
        <View style={styles.results}>
          <View style={styles.divider} />

          {result.messages.map((msg, i) => (
            <View key={i} style={[styles.msgCard, msg.role === 'defender' ? styles.defCard : styles.atkCard]}>
              <View style={styles.msgHeader}>
                <View style={[styles.roleBadge, msg.role === 'defender' ? styles.defBadge : styles.atkBadge]}>
                  <Text style={styles.roleBadgeText}>{msg.role === 'defender' ? '⚔ Defender' : '🗡 Attacker'} · R{msg.round}</Text>
                </View>
              </View>
              <Text style={styles.msgText}>{msg.content}</Text>
            </View>
          ))}

          {/* Conclusion */}
          <View style={styles.conclusionCard}>
            <Text style={styles.conclusionLabel}>Conclusion</Text>
            <Text style={styles.conclusionText}>{result.conclusion}</Text>
          </View>

          {/* Rating */}
          <View style={styles.ratingCard}>
            <View style={styles.ratingRow}>
              <Text style={styles.ratingScore}>{result.rating.score}</Text>
              <View>
                <Text style={styles.ratingLabel}>Overall Score</Text>
                {result.rating.isGeniusLevel && (
                  <View style={styles.geniusBadge}>
                    <Text style={styles.geniusBadgeText}>✦ Genius Level</Text>
                  </View>
                )}
              </View>
            </View>
            <View style={styles.ratingGrid}>
              <RatingItem label="Originality" value={result.rating.originality} />
              <RatingItem label="Depth" value={result.rating.depth} />
              <RatingItem label="Potential" value={result.rating.potential} />
            </View>
            <Text style={styles.verdict}>"{result.rating.verdict}"</Text>
          </View>

          {/* Save */}
          <TouchableOpacity
            style={[styles.saveBtn, saved && styles.saveBtnDone]}
            onPress={handleSave}
            disabled={saved}
            activeOpacity={0.8}
          >
            <Feather name={saved ? 'check' : 'archive'} size={16} color={saved ? C.secondary : C.foreground} />
            <Text style={[styles.saveBtnText, saved && { color: C.secondary }]}>
              {saved ? 'Saved to Vault' : 'Save to Vault'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function RatingItem({ label, value }: { label: string; value: number }) {
  return (
    <View style={ratingItemStyles.container}>
      <Text style={ratingItemStyles.value}>{value}<Text style={ratingItemStyles.max}>/10</Text></Text>
      <Text style={ratingItemStyles.label}>{label}</Text>
    </View>
  );
}

const ratingItemStyles = StyleSheet.create({
  container: { alignItems: 'center', flex: 1 },
  value: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, color: C.primary },
  max: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 14, color: C.mutedForeground },
  label: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 12, color: C.mutedForeground, marginTop: 2 },
});

const styles = StyleSheet.create({
  container: { padding: 20, gap: 16 },
  header: { gap: 4 },
  title: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 28, color: C.foreground },
  subtitle: { fontFamily: 'CormorantGaramond_400Regular_Italic', fontSize: 15, color: C.mutedForeground },
  pillsRow: { marginHorizontal: -20, paddingLeft: 20 },
  pill: {
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1,
    borderColor: C.border, backgroundColor: C.card,
  },
  pillActive: { backgroundColor: C.primary, borderColor: C.primary },
  pillText: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 14, color: C.mutedForeground },
  pillTextActive: { color: C.primaryForeground, fontFamily: 'CormorantGaramond_600SemiBold' },
  input: {
    borderWidth: 1, borderColor: C.border, borderRadius: 8,
    padding: 14, minHeight: 120,
    fontFamily: 'CormorantGaramond_400Regular', fontSize: 16,
    color: C.foreground, backgroundColor: C.card, lineHeight: 24,
  },
  charCount: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 12, color: C.mutedForeground, textAlign: 'right', marginTop: -8 },
  btn: {
    backgroundColor: C.primary, paddingVertical: 14,
    borderRadius: 8, alignItems: 'center',
  },
  btnDisabled: { opacity: 0.55 },
  btnInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnText: { fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 17, color: C.primaryForeground },
  loadingMsg: { fontFamily: 'CormorantGaramond_400Regular_Italic', fontSize: 15, color: C.mutedForeground, textAlign: 'center' },
  errorMsg: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 14, color: C.destructive, textAlign: 'center' },
  results: { gap: 12 },
  divider: { height: 1, backgroundColor: C.border, marginVertical: 4 },
  msgCard: { borderRadius: 8, padding: 14, gap: 10 },
  defCard: { backgroundColor: '#F3EDF5', borderLeftWidth: 3, borderLeftColor: C.primary },
  atkCard: { backgroundColor: '#EDF0F5', borderLeftWidth: 3, borderLeftColor: C.secondary },
  msgHeader: { flexDirection: 'row' },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  defBadge: { backgroundColor: C.primary + '22' },
  atkBadge: { backgroundColor: C.secondary + '22' },
  roleBadgeText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 12, color: C.foreground },
  msgText: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 15, color: C.foreground, lineHeight: 22 },
  conclusionCard: { backgroundColor: C.card, borderRadius: 8, padding: 14, borderWidth: 1, borderColor: C.border, gap: 6 },
  conclusionLabel: { fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 13, color: C.mutedForeground, textTransform: 'uppercase', letterSpacing: 1 },
  conclusionText: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 16, color: C.foreground, lineHeight: 24 },
  ratingCard: { backgroundColor: C.primary + '0F', borderRadius: 8, padding: 16, gap: 14, borderWidth: 1, borderColor: C.primary + '30' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  ratingScore: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 52, color: C.primary, lineHeight: 56 },
  ratingLabel: { fontFamily: 'CormorantGaramond_400Regular', fontSize: 14, color: C.mutedForeground },
  geniusBadge: { backgroundColor: '#F5E6A0', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, marginTop: 4 },
  geniusBadgeText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 12, color: '#8B6914' },
  ratingGrid: { flexDirection: 'row', gap: 8 },
  verdict: { fontFamily: 'CormorantGaramond_400Regular_Italic', fontSize: 15, color: C.foreground, textAlign: 'center', lineHeight: 22 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 8, borderWidth: 1, borderColor: C.border, backgroundColor: C.card },
  saveBtnDone: { borderColor: C.secondary + '60', backgroundColor: C.secondary + '08' },
  saveBtnText: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 15, color: C.foreground },
});
