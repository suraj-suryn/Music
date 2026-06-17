import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  TextInput, Alert,
} from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import YoutubeIframe from 'react-native-youtube-iframe';
import { Audio } from 'expo-av';
import {
  useRoom, useRoomStore, useAuthStore, useQueueStore,
  usePlaybackStore, getSocket,
} from '@groovesync/shared';

export default function RoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const { currentRoom, fetchRoom } = useRoomStore();
  const queue = useQueueStore((s) => s.queue);
  const playback = usePlaybackStore();
  const socket = getSocket();

  const soundRef = useRef<Audio.Sound | null>(null);
  const [ytPlaying, setYtPlaying] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlTitle, setUrlTitle] = useState('');

  useRoom(id);

  useEffect(() => {
    if (id) fetchRoom(id);
  }, [id]);

  useEffect(() => {
    if (currentRoom) navigation.setOptions({ title: currentRoom.name });
  }, [currentRoom?.name]);

  // Handle playback state changes for MP3
  useEffect(() => {
    if (playback.source !== 'upload' || !playback.trackUrl) return;
    const delay = Math.max(0, playback.startedAtServerTime - Date.now());
    setTimeout(async () => {
      if (soundRef.current) { await soundRef.current.unloadAsync(); }
      const { sound } = await Audio.Sound.createAsync({ uri: playback.trackUrl! });
      soundRef.current = sound;
      await sound.setPositionAsync(playback.positionAtStartMs);
      if (playback.isPlaying) await sound.playAsync();
    }, delay);
  }, [playback.trackId, playback.isPlaying, playback.positionAtStartMs]);

  // Handle YouTube playback state
  useEffect(() => {
    if (playback.source !== 'youtube') return;
    setYtPlaying(playback.isPlaying);
  }, [playback.isPlaying, playback.source]);

  const myRole = currentRoom?.members.find((m) => m.userId === user?.id)?.role;
  const canControl = myRole === 'admin' || myRole === 'dj';

  const parseYouTubeId = (url: string) => {
    const m = url.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  };

  const addOrPlay = () => {
    const ytId = parseYouTubeId(urlInput.trim());
    if (ytId) {
      const track = {
        id: ytId, source: 'youtube',
        title: urlTitle || `YouTube: ${ytId}`,
        url: `https://www.youtube.com/watch?v=${ytId}`,
        durationMs: 0,
      };
      if (canControl) socket.emit('LOAD_TRACK', track);
      else socket.emit('QUEUE_ADD', track);
      setUrlInput(''); setUrlTitle('');
      return;
    }
    if (urlInput.includes('soundcloud.com')) {
      const track = {
        id: urlInput.trim(), source: 'soundcloud',
        title: urlTitle || urlInput.trim(),
        url: urlInput.trim(), durationMs: 0,
      };
      if (canControl) socket.emit('LOAD_TRACK', track);
      else socket.emit('QUEUE_ADD', track);
      setUrlInput(''); setUrlTitle('');
      return;
    }
    Alert.alert('Invalid URL', 'Please enter a YouTube or SoundCloud URL');
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      {/* YouTube Player */}
      {playback.source === 'youtube' && playback.trackId && (
        <YoutubeIframe
          videoId={playback.trackId}
          height={220}
          play={ytPlaying}
          initialPlayerParams={{ controls: false, modestbranding: true }}
        />
      )}

      {/* SoundCloud: show link (SC Widget not natively supported in RN) */}
      {playback.source === 'soundcloud' && playback.trackUrl && (
        <View style={styles.scCard}>
          <Text style={styles.scTitle}>🌊 SoundCloud</Text>
          <Text style={styles.scTrack} numberOfLines={2}>{playback.trackTitle}</Text>
        </View>
      )}

      {/* MP3 */}
      {playback.source === 'upload' && (
        <View style={styles.mp3Card}>
          <Text style={styles.mp3Icon}>🎵</Text>
          <Text style={styles.mp3Title}>{playback.trackTitle || 'Playing...'}</Text>
        </View>
      )}

      {/* No track */}
      {!playback.trackId && (
        <View style={styles.emptyPlayer}>
          <Text style={styles.emptyText}>No track loaded</Text>
        </View>
      )}

      {/* DJ Controls */}
      {canControl && (
        <View style={styles.controls}>
          <TouchableOpacity style={styles.ctrlBtn} onPress={() => socket.emit('PLAY', { positionMs: 0 })}>
            <Text style={styles.ctrlText}>▶ Play</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.ctrlBtn, styles.ctrlSecondary]} onPress={() => socket.emit('PAUSE')}>
            <Text style={[styles.ctrlText, { color: '#e8e8f0' }]}>⏸ Pause</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.ctrlBtn, styles.ctrlSecondary]} onPress={() => socket.emit('SKIP')}>
            <Text style={[styles.ctrlText, { color: '#e8e8f0' }]}>⏭ Skip</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Add Track */}
      <View style={styles.addSection}>
        <Text style={styles.sectionTitle}>Add Track</Text>
        <TextInput style={styles.input} placeholder="YouTube or SoundCloud URL" placeholderTextColor="#8888aa"
          value={urlInput} onChangeText={setUrlInput} autoCapitalize="none" />
        <TextInput style={styles.input} placeholder="Title (optional)" placeholderTextColor="#8888aa"
          value={urlTitle} onChangeText={setUrlTitle} />
        <TouchableOpacity style={styles.addBtn} onPress={addOrPlay}>
          <Text style={styles.addBtnText}>{canControl ? '▶ Play Now' : '+ Add to Queue'}</Text>
        </TouchableOpacity>
      </View>

      {/* Queue */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Queue ({queue.length})</Text>
        {queue.map((track, i) => (
          <View key={track.id + i} style={styles.queueItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.qTrack} numberOfLines={1}>{track.title}</Text>
              <Text style={styles.qMeta}>by {track.addedBy}</Text>
            </View>
            {canControl && (
              <TouchableOpacity onPress={() => socket.emit('QUEUE_REMOVE', track.id)}>
                <Text style={{ color: '#e05252', fontSize: 18 }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
        {queue.length === 0 && <Text style={styles.empty}>Queue is empty</Text>}
      </View>

      {/* Members */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Members</Text>
        {currentRoom?.members.map((m) => (
          <View key={m.userId} style={styles.memberRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{m.username[0].toUpperCase()}</Text>
            </View>
            <Text style={styles.memberName}>{m.username}</Text>
            <Text style={styles.memberRole}>{m.role}</Text>
            {myRole === 'admin' && m.userId !== user?.id && m.role === 'listener' && (
              <TouchableOpacity onPress={() => socket.emit('GRANT_DJ', m.userId)}>
                <Text style={styles.djBtn}>🎧 DJ</Text>
              </TouchableOpacity>
            )}
            {myRole === 'admin' && m.role === 'dj' && m.userId !== user?.id && (
              <TouchableOpacity onPress={() => socket.emit('REVOKE_DJ', m.userId)}>
                <Text style={[styles.djBtn, { color: '#e05252' }]}>✕ DJ</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0f0f13' },
  content: { padding: 16 },
  emptyPlayer: {
    height: 160, backgroundColor: '#1a1a24', borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
    borderWidth: 1, borderColor: '#2e2e44',
  },
  emptyText: { color: '#8888aa', fontStyle: 'italic' },
  scCard: {
    backgroundColor: '#ff5500', borderRadius: 10, padding: 20, marginBottom: 16,
  },
  scTitle: { color: '#fff', fontSize: 12, marginBottom: 4 },
  scTrack: { color: '#fff', fontSize: 16, fontWeight: '600' },
  mp3Card: {
    backgroundColor: '#1a1a24', borderRadius: 10, padding: 24, alignItems: 'center',
    marginBottom: 16, borderWidth: 1, borderColor: '#2e2e44',
  },
  mp3Icon: { fontSize: 40, marginBottom: 8 },
  mp3Title: { color: '#e8e8f0', fontSize: 16, fontWeight: '600' },
  controls: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  ctrlBtn: { flex: 1, backgroundColor: '#7c5cfc', borderRadius: 10, padding: 12, alignItems: 'center' },
  ctrlSecondary: { backgroundColor: '#242436', borderWidth: 1, borderColor: '#2e2e44' },
  ctrlText: { color: '#fff', fontWeight: '600' },
  addSection: { marginBottom: 20 },
  sectionTitle: { color: '#8888aa', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 },
  input: {
    backgroundColor: '#242436', color: '#e8e8f0', borderRadius: 10,
    padding: 12, marginBottom: 10, fontSize: 14, borderWidth: 1, borderColor: '#2e2e44',
  },
  addBtn: { backgroundColor: '#7c5cfc', borderRadius: 10, padding: 12, alignItems: 'center' },
  addBtnText: { color: '#fff', fontWeight: '600' },
  section: { marginBottom: 24 },
  queueItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#1a1a24',
    borderRadius: 10, padding: 12, marginBottom: 8, gap: 10,
    borderWidth: 1, borderColor: '#2e2e44',
  },
  qTrack: { color: '#e8e8f0', fontSize: 14 },
  qMeta: { color: '#8888aa', fontSize: 12, marginTop: 2 },
  empty: { color: '#8888aa', fontStyle: 'italic', fontSize: 13 },
  memberRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10,
  },
  avatar: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#7c5cfc',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  memberName: { flex: 1, color: '#e8e8f0', fontSize: 14 },
  memberRole: { color: '#8888aa', fontSize: 12 },
  djBtn: { color: '#7c5cfc', fontSize: 13, fontWeight: '600' },
});
