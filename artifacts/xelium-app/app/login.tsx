import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, ScrollView, Platform, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '@/contexts/auth';
import { useLoginUser, useRegisterUser } from '@workspace/api-client-react';
import colors from '@/constants/colors';

const C = colors.light;
const ADMIN_PASS = 'xelium_admin_2025';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);

  const loginMutation = useLoginUser();
  const registerMutation = useRegisterUser();
  const isPending = loginMutation.isPending || registerMutation.isPending;

  const handleSubmit = async () => {
    setError('');
    if (!username.trim() || !password.trim()) {
      setError('Username and password are required.');
      return;
    }
    if (mode === 'register' && !displayName.trim()) {
      setError('Display name is required.');
      return;
    }

    // Admin shortcut (mobile is login-only for admin, no build download)
    if (username === 'admin' && password === ADMIN_PASS) {
      setError('Admin access is web-only.');
      return;
    }

    if (mode === 'login') {
      loginMutation.mutate(
        { data: { username: username.trim(), password } },
        {
          onSuccess: (res) => login(res),
          onError: () => setError('Invalid credentials. Try again.'),
        }
      );
    } else {
      registerMutation.mutate(
        { data: { username: username.trim(), password, displayName: displayName.trim() } },
        {
          onSuccess: (res) => login(res),
          onError: () => setError('Registration failed. Username may already be taken.'),
        }
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: C.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <View style={styles.logoArea}>
          <Feather name="feather" size={44} color={C.primary} strokeWidth={1} />
          <Text style={styles.appName}>Xelium</Text>
          <Text style={styles.tagline}>The private training ground for brilliant minds.</Text>
        </View>

        {/* Mode toggle */}
        <View style={styles.toggleRow}>
          <TouchableOpacity onPress={() => { setMode('login'); setError(''); }} style={styles.toggleBtn}>
            <Text style={[styles.toggleText, mode === 'login' && styles.toggleActive]}>Enter Vault</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity onPress={() => { setMode('register'); setError(''); }} style={styles.toggleBtn}>
            <Text style={[styles.toggleText, mode === 'register' && styles.toggleActive]}>Begin Journey</Text>
          </TouchableOpacity>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {mode === 'register' && (
            <View style={styles.field}>
              <Text style={styles.label}>Moniker (Display Name)</Text>
              <TextInput
                style={styles.input}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Aristotle"
                placeholderTextColor={C.mutedForeground}
                autoCapitalize="words"
              />
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Scholar ID (Username)</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              placeholder="username"
              placeholderTextColor={C.mutedForeground}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Passphrase</Text>
            <View style={styles.passRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••"
                placeholderTextColor={C.mutedForeground}
                secureTextEntry={!showPass}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={() => setShowPass(v => !v)} style={styles.eyeBtn}>
                <Feather name={showPass ? 'eye-off' : 'eye'} size={18} color={C.mutedForeground} />
              </TouchableOpacity>
            </View>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.submitBtn, isPending && styles.submitDisabled]}
            onPress={handleSubmit}
            disabled={isPending}
            activeOpacity={0.8}
          >
            {isPending
              ? <ActivityIndicator color={C.primaryForeground} />
              : <Text style={styles.submitText}>{mode === 'login' ? 'Enter' : 'Begin'}</Text>
            }
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  logoArea: {
    alignItems: 'center',
    marginBottom: 40,
  },
  appName: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontSize: 52,
    color: C.foreground,
    marginTop: 12,
  },
  tagline: {
    fontFamily: 'CormorantGaramond_400Regular_Italic',
    fontSize: 16,
    color: C.mutedForeground,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22,
    maxWidth: 280,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: C.border,
    marginBottom: 28,
    paddingBottom: 16,
    gap: 16,
  },
  toggleBtn: { paddingVertical: 4 },
  toggleText: {
    fontFamily: 'CormorantGaramond_400Regular',
    fontSize: 18,
    color: C.mutedForeground,
  },
  toggleActive: {
    color: C.primary,
    fontFamily: 'CormorantGaramond_600SemiBold',
  },
  divider: { width: 1, height: 20, backgroundColor: C.border },
  form: { width: '100%', gap: 18 },
  field: { gap: 6 },
  label: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    fontSize: 15,
    color: C.foreground,
  },
  input: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'CormorantGaramond_400Regular',
    fontSize: 16,
    color: C.foreground,
    backgroundColor: C.card,
  },
  passRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyeBtn: { padding: 10 },
  error: {
    fontFamily: 'CormorantGaramond_400Regular',
    fontSize: 14,
    color: C.destructive,
    textAlign: 'center',
  },
  submitBtn: {
    backgroundColor: C.primary,
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  submitDisabled: { opacity: 0.65 },
  submitText: {
    fontFamily: 'PlayfairDisplay_600SemiBold',
    fontSize: 18,
    color: C.primaryForeground,
    letterSpacing: 1,
  },
});
