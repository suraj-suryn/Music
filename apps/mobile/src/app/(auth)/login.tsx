import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@groovesync/shared';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, loading, error, clearError } = useAuthStore();
  const router = useRouter();

  const submit = async () => {
    clearError();
    await login(email, password);
    if (useAuthStore.getState().user) router.replace('/(tabs)');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>🎵 GrooveSync</Text>
      <Text style={styles.subtitle}>Sign in</Text>
      <TextInput
        style={styles.input} placeholder="Email" placeholderTextColor="#8888aa"
        value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none"
      />
      <TextInput
        style={styles.input} placeholder="Password" placeholderTextColor="#8888aa"
        value={password} onChangeText={setPassword} secureTextEntry
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <TouchableOpacity style={styles.btn} onPress={submit} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Sign In</Text>}
      </TouchableOpacity>
      <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
        <Text style={styles.link}>No account? Register</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f13', alignItems: 'center', justifyContent: 'center', padding: 24 },
  logo: { fontSize: 28, color: '#7c5cfc', fontWeight: '700', marginBottom: 6 },
  subtitle: { fontSize: 18, color: '#8888aa', marginBottom: 24 },
  input: {
    width: '100%', backgroundColor: '#242436', color: '#e8e8f0',
    borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 15,
    borderWidth: 1, borderColor: '#2e2e44',
  },
  error: { color: '#e05252', marginBottom: 10, fontSize: 13 },
  btn: {
    width: '100%', backgroundColor: '#7c5cfc', borderRadius: 10,
    padding: 14, alignItems: 'center', marginBottom: 16,
  },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  link: { color: '#7c5cfc', fontSize: 14 },
});
