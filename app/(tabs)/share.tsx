'use client';

import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert, TouchableOpacity, Platform, Image, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { sessionsRepo } from '../../src/db';
import { initDatabase } from '../../src/db';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';

export default function ShareScreen() {
  const router = useRouter();
  const [sessions, setSessions] = useState<Array<{
    id: string;
    startedAt: number;
    endedAt: number | null;
    peakViewers: number;
    totalComments: number;
    totalGifts: number;
    screenshotPath: string | null;
    videoPath: string | null;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [sharingId, setSharingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadSessions() {
      try {
        await initDatabase();
        const recentSessions = await sessionsRepo.getRecent(20);
        setSessions(recentSessions);
      } catch (error) {
        console.error('Load sessions error:', error);
      } finally {
        setLoading(false);
      }
    }
    loadSessions();
  }, []);

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (startedAt: number, endedAt: number | null) => {
    const end = endedAt || Date.now();
    const diff = end - startedAt;
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleShare = async (session: typeof sessions[0]) => {
    setSharingId(session.id);
    try {
      // For now, just show options
      Alert.alert(
        'Compartir resultado',
        `Simulación: ${formatDate(session.startedAt)}\nEspectadores máx: ${session.peakViewers.toLocaleString()}\nComentarios: ${session.totalComments}\nRegalos: ${session.totalGifts}`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Capturar pantalla', onPress: () => captureScreenshot(session) },
          { text: 'Ver detalles', onPress: () => viewSessionDetails(session) },
        ]
      );
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert('Error', 'No se pudo compartir');
    } finally {
      setSharingId(null);
    }
  };

  const captureScreenshot = async (session: typeof sessions[0]) => {
    Alert.alert('Captura', 'Función de captura en desarrollo. Usa la captura de pantalla del sistema (Power + Volume Down).');
  };

  const viewSessionDetails = (session: typeof sessions[0]) => {
    Alert.alert(
      'Detalles de la sesión',
      `Fecha: ${formatDate(session.startedAt)}\nDuración: ${formatDuration(session.startedAt, session.endedAt)}\nEspectadores máximos: ${session.peakViewers.toLocaleString()}\nTotal comentarios: ${session.totalComments}\nTotal regalos: ${session.totalGifts}`,
      [{ text: 'OK' }]
    );
  };

  const handleDeleteSession = (sessionId: string) => {
    Alert.alert(
      'Eliminar sesión',
      '¿Eliminar esta simulación del historial?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: async () => {
          // Would delete from DB
          setSessions(sessions.filter(s => s.id !== sessionId));
        }},
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#E1306C" />
        <Text style={styles.loadingText}>Cargando historial...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Historial y compartir</Text>
        <Text style={styles.subtitle}>
          {sessions.length} simulación{sessions.length !== 1 ? 'es' : ''} guardada{sessions.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {sessions.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyTitle}>No hay simulaciones aún</Text>
          <Text style={styles.emptyDescription}>
            Inicia tu primera simulación desde la pantalla de inicio
          </Text>
          <TouchableOpacity style={styles.emptyButton} onPress={() => router.push('/(tabs)/')}>
            <Text style={styles.emptyButtonText}>Crear simulación</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.sessionsList}>
          {sessions.map((session) => (
            <TouchableOpacity
              key={session.id}
              style={styles.sessionCard}
              onPress={() => handleShare(session)}
            >
              <View style={styles.sessionCardMain}>
                <View style={styles.sessionCardHeader}>
                  <Text style={styles.sessionCardDate}>{formatDate(session.startedAt)}</Text>
                  <View style={styles.sessionCardStatus}>
                    <View style={[
                      styles.statusDot,
                      session.endedAt ? styles.statusDotEnded : styles.statusDotLive,
                    ]} />
                    <Text style={styles.sessionCardStatusText}>
                      {session.endedAt ? 'Finalizada' : 'En vivo'}
                    </Text>
                  </View>
                </View>
                <View style={styles.sessionCardStats}>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{session.peakViewers.toLocaleString()}</Text>
                    <Text style={styles.statLabel}>Máx. espectadores</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{session.totalComments}</Text>
                    <Text style={styles.statLabel}>Comentarios</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{session.totalGifts}</Text>
                    <Text style={styles.statLabel}>Regalos</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{formatDuration(session.startedAt, session.endedAt)}</Text>
                    <Text style={styles.statLabel}>Duración</Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={(e) => {
                  e.stopPropagation();
                  handleDeleteSession(session.id);
                }}
              >
                <Text style={styles.deleteButtonText}>Eliminar</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#8E8E8E',
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: '#8E8E8E',
    marginTop: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 15,
    color: '#8E8E8E',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  emptyButton: {
    backgroundColor: '#E1306C',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
    shadowColor: '#E1306C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  sessionsList: {
    gap: 12,
  },
  sessionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DBDBDB',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sessionCardMain: {
    padding: 16,
  },
  sessionCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sessionCardDate: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
  },
  sessionCardStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusDotLive: {
    backgroundColor: '#FF0000',
  },
  statusDotEnded: {
    backgroundColor: '#8E8E8E',
  },
  sessionCardStatusText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8E8E8E',
  },
  sessionCardStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
  },
  statLabel: {
    fontSize: 11,
    color: '#8E8E8E',
    marginTop: 2,
    textAlign: 'center',
  },
  deleteButton: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#DBDBDB',
    alignItems: 'center',
  },
  deleteButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#B91C1C',
  },
});