import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore, useRoomStore } from '@groovesync/shared';

export default function DashboardScreen() {
  const { user, logout } = useAuthStore();
  const { rooms, fetchRooms, createRoom, joinByToken } = useRoomStore();
  const router = useRouter();
  const [newName, setNewName] = useState('');
  const [inviteInput, setInviteInput] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => { fetchRooms(); }, []);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    const room = await createRoom(newName.trim());
    setCreating(false);
    if (room) { setNewName(''); router.push(`/room/${room._id}`); }
  };

  const handleJoin = async () => {
    const token = inviteInput.trim().split('/').pop() || '';
    if (!token) return;
    const room = await joinByToken(token);
    if (room) router.push(`/room/${room._id}`);
    else Alert.alert('Error', 'Invalid invite link');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>🎵 GrooveSync</Text>
        <TouchableOpacity onPress={logout}>
          <Text style={styles.logout}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Create */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Create Room</Text>
        <TextInput style={styles.input} placeholder="Room name" placeholderTextColor="#8888aa"
          value={newName} onChangeText={setNewName} />
        <TouchableOpacity style={styles.btn} onPress={handleCreate} disabled={creating}>
          {creating ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>+ Create</Text>}
        </TouchableOpacity>
      </View>

      {/* Join */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Join via Invite</Text>
        <TextInput style={styles.input} placeholder="Paste invite link" placeholderTextColor="#8888aa"
          value={inviteInput} onChangeText={setInviteInput} autoCapitalize="none" />
        <TouchableOpacity style={[styles.btn, styles.btnSecondary]} onPress={handleJoin}>
          <Text style={[styles.btnText, { color: '#e8e8f0' }]}>Join Room</Text>
        </TouchableOpacity>
      </View>

      {/* My Rooms */}
      <Text style={styles.sectionTitle}>My Rooms</Text>
      <FlatList
        data={rooms}
        keyExtractor={(r) => r._id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.roomCard} onPress={() => router.push(`/room/${item._id}`)}>
            <Text style={styles.roomName}>{item.name}</Text>
            <Text style={styles.roomMeta}>{item.members.length} member(s)</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No rooms yet</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f13', padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  logo: { fontSize: 20, color: '#7c5cfc', fontWeight: '700' },
  logout: { color: '#8888aa', fontSize: 14 },
  section: { marginBottom: 20 },
  sectionTitle: { color: '#8888aa', fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 },
  input: {
    backgroundColor: '#242436', color: '#e8e8f0', borderRadius: 10,
    padding: 12, marginBottom: 10, fontSize: 15, borderWidth: 1, borderColor: '#2e2e44',
  },
  btn: { backgroundColor: '#7c5cfc', borderRadius: 10, padding: 12, alignItems: 'center' },
  btnSecondary: { backgroundColor: '#242436', borderWidth: 1, borderColor: '#2e2e44' },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  roomCard: {
    backgroundColor: '#1a1a24', borderRadius: 10, padding: 16,
    marginBottom: 10, borderWidth: 1, borderColor: '#2e2e44',
  },
  roomName: { color: '#e8e8f0', fontSize: 16, fontWeight: '600' },
  roomMeta: { color: '#8888aa', fontSize: 13, marginTop: 4 },
  empty: { color: '#8888aa', fontStyle: 'italic', fontSize: 13 },
});
