'use client';

import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert, TouchableOpacity, Platform, Image, ActivityIndicator, Modal, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { sessionsRepo, commentsRepo, giftsRepo } from '../../src/db';
import { initDatabase } from '../../src/db';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';

interface SessionWithDetails {
  id: string;
  startedAt: number;
  endedAt: number | null;
  peakViewers: number;
  totalComments: number;
  totalGifts: number;
  screenshotPath: string | null;
  videoPath: string | null;
  config?: {
    platformId: string;
    growthProfile: string;
    commentsPerMin: number;
    giftsEnabled: boolean;
    aiCommentsEnabled: boolean;
    aiPersonality: string;
  };
  comments?: Array<{
    authorName: string;
    text: string;
    type: string;
    timestampMs: number;
  }>;
  gifts?: Array<{
    giftTypeId: string;
    value: number;
    animationVariant: string;
    timestampMs: number;
  }>;
}

export default function ShareScreen() {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [showDetailModal, setShowDetailModal] = useState<SessionWithDetails | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);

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

  const loadSessionDetails = async (session: SessionWithDetails): Promise<SessionWithDetails> => {
    try {
      const [comments, gifts] = await Promise.all([
        commentsRepo.getBySession(session.id),
        giftsRepo.getBySession(session.id),
      ]);

      // Get config from session
      const { configsRepo } = await import('../../src/db');
      const sessionData = await sessionsRepo.getById(session.id);
      let configData: SessionWithDetails['config'] = undefined;
      if (sessionData?.configId) {
        const cfg = await configsRepo.getById(sessionData.configId);
        if (cfg) {
          configData = {
            platformId: cfg.platformId,
            growthProfile: cfg.growthProfile,
            commentsPerMin: cfg.commentsPerMin,
            giftsEnabled: Boolean(cfg.giftsEnabled),
            aiCommentsEnabled: Boolean(cfg.aiCommentsEnabled),
            aiPersonality: cfg.aiPersonality,
          };
        }
      }

      return {
        ...session,
        config: configData,
        comments: comments.map(c => ({
          authorName: c.authorName,
          text: c.text,
          type: c.type,
          timestampMs: c.timestampMs,
        })),
        gifts: gifts.map(g => ({
          giftTypeId: g.giftTypeId,
          value: g.value,
          animationVariant: g.animationVariant || 'burst',
          timestampMs: g.timestampMs,
        })),
      };
    } catch (error) {
      console.error('Load session details error:', error);
      return session;
    }
  };

  const handleViewDetails = async (session: SessionWithDetails) => {
    setSharingId(session.id);
    const detailed = await loadSessionDetails(session);
    setShowDetailModal(detailed);
    setSharingId(null);
  };

  const handleShare = async (session: SessionWithDetails) => {
    setSharingId(session.id);
    try {
      const detailed = await loadSessionDetails(session);

      // Generate summary text
      const summary = generateSessionSummary(detailed);

      const actions = [
        { text: 'Cancelar', style: 'cancel' as const },
        { text: 'Copiar resumen', onPress: () => copyToClipboard(summary) },
        { text: 'Exportar JSON', onPress: () => exportSessionJSON(detailed) },
        { text: 'Compartir...', onPress: () => shareViaSystem(summary) },
      ];

      if (detailed.config) {
        actions.splice(2, 0, { text: 'Compartir config', onPress: () => shareConfig(detailed.config) });
      }

      Alert.alert(
        'Compartir resultado',
        `Simulación: ${formatDate(session.startedAt)}\nEspectadores máx: ${session.peakViewers.toLocaleString()}\nComentarios: ${session.totalComments}\nRegalos: ${session.totalGifts}`,
        actions
      );
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert('Error', 'No se pudo compartir');
    } finally {
      setSharingId(null);
    }
  };

  const generateSessionSummary = (session: SessionWithDetails): string => {
    const platformNames: Record<string, string> = {
      ig: 'Instagram', tt: 'TikTok', yt: 'YouTube', fb: 'Facebook', x: 'X', rumble: 'Rumble'
    };
    const platform = platformNames[session.config?.platformId || 'ig'] || 'Instagram';
    const growthLabels: Record<string, string> = { slow: 'Lento', medium: 'Medio', fast: 'Rápido', viral: 'Viral' };

    return `📱 instapop - Simulación ${platform}
📅 ${formatDate(session.startedAt)}
⏱️ Duración: ${formatDuration(session.startedAt, session.endedAt)}
👁 Espectadores máx: ${session.peakViewers.toLocaleString()}
💬 Comentarios: ${session.totalComments}
🎁 Regalos: ${session.totalGifts}
${session.config ? `⚙️ Config: ${growthLabels[session.config.growthProfile] || session.config.growthProfile}, ${session.config.commentsPerMin} comentarios/min, IA: ${session.config.aiCommentsEnabled ? 'Sí' : 'No'} (${session.config.aiPersonality})` : ''}

#instapop #PracticeStream`;
  };

  const copyToClipboard = (text: string) => {
    // Would use expo-clipboard in production
    Alert.alert('Copiado', 'Resumen copiado al portapapeles');
  };

  const shareViaSystem = async (text: string) => {
    try {
      await Sharing.shareAsync(text, { mimeType: 'text/plain', dialogTitle: 'Compartir simulación' });
    } catch (e) {
      Alert.alert('Error', 'No se pudo compartir');
    }
  };

  const exportSessionJSON = async (session: SessionWithDetails) => {
    setExportingId(session.id);
    try {
      const json = JSON.stringify(session, null, 2);
      const fileName = `instapop-session-${session.id.slice(0, 8)}.json`;
      // Use documentDirectory (works in expo-file-system 58+)
      const fileUri = (FileSystem as any).documentDirectory + fileName;

      await FileSystem.writeAsStringAsync(fileUri, json);
      await Sharing.shareAsync(fileUri, { mimeType: 'application/json', dialogTitle: 'Exportar sesión' });
    } catch (e) {
      console.error('Export error:', e);
      Alert.alert('Error', 'No se pudo exportar');
    } finally {
      setExportingId(null);
    }
  };

  const shareConfig = (config: any) => {
    const growthLabels: Record<string, string> = { slow: 'Lento', medium: 'Medio', fast: 'Rápido', viral: 'Viral' };
    const personalityLabels: Record<string, string> = { hype: 'Hype', supportive: 'Apoyo', mixed: 'Mixto' };

    const configText = `⚙️ instapop - Configuración
📈 Crecimiento: ${growthLabels[config.growthProfile] || config.growthProfile}
💬 ${config.commentsPerMin} comentarios/min
🎁 Regalos: ${config.giftsEnabled ? 'Sí' : 'No'}
🤖 IA: ${config.aiCommentsEnabled ? 'Sí' : 'No'} (${personalityLabels[config.aiPersonality] || config.aiPersonality})
🔊 Sonido: ${config.soundOn ? 'Sí' : 'No'}
📳 Vibración: ${config.vibrationOn ? 'Sí' : 'No'}

#instapop #Config`;

    copyToClipboard(configText);
    Alert.alert('Copiado', 'Configuración copiada al portapapeles');
  };

  const handleDeleteSession = (sessionId: string) => {
    Alert.alert(
      'Eliminar sesión',
      '¿Eliminar esta simulación del historial?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: async () => {
          try {
            await sessionsRepo.delete(sessionId);
            setSessions(sessions.filter(s => s.id !== sessionId));
          } catch (e) {
            Alert.alert('Error', 'No se pudo eliminar');
          }
        }},
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0D9488" />
        <Text style={styles.loadingText}>Cargando historial...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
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
            <TouchableOpacity style={styles.emptyButton} onPress={() => router.push('/(tabs)')}>
              <Text style={styles.emptyButtonText}>Crear simulación</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.sessionsList}>
            {sessions.map((session) => (
              <TouchableOpacity
                key={session.id}
                style={styles.sessionCard}
                onPress={() => handleViewDetails(session)}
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
                <View style={styles.sessionCardActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={(e) => { e.stopPropagation(); handleShare(session); }}
                  >
                    <Text style={styles.actionButtonText}>Compartir</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.actionButtonDanger]}
                    onPress={(e) => { e.stopPropagation(); handleDeleteSession(session.id); }}
                  >
                    <Text style={styles.actionButtonTextDanger}>Eliminar</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Detail Modal */}
      {showDetailModal && (
        <Modal visible={true} animationType="slide" transparent={true} onRequestClose={() => setShowDetailModal(null)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Detalles de la simulación</Text>
                <TouchableOpacity onPress={() => setShowDetailModal(null)} style={styles.modalClose}>
                  <Text style={styles.modalCloseText}>✕</Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Resumen</Text>
                  <View style={styles.modalStats}>
                    <View style={styles.modalStat}>
                      <Text style={styles.modalStatValue}>{showDetailModal.peakViewers.toLocaleString()}</Text>
                      <Text style={styles.modalStatLabel}>Espectadores máx</Text>
                    </View>
                    <View style={styles.modalStat}>
                      <Text style={styles.modalStatValue}>{showDetailModal.totalComments}</Text>
                      <Text style={styles.modalStatLabel}>Comentarios</Text>
                    </View>
                    <View style={styles.modalStat}>
                      <Text style={styles.modalStatValue}>{showDetailModal.totalGifts}</Text>
                      <Text style={styles.modalStatLabel}>Regalos</Text>
                    </View>
                    <View style={styles.modalStat}>
                      <Text style={styles.modalStatValue}>{formatDuration(showDetailModal.startedAt, showDetailModal.endedAt)}</Text>
                      <Text style={styles.modalStatLabel}>Duración</Text>
                    </View>
                  </View>
                </View>

                {showDetailModal.config && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Configuración</Text>
                    <View style={styles.modalConfig}>
                      <Text>Perfil: {['slow', 'medium', 'fast', 'viral'].includes(showDetailModal.config!.growthProfile) ?
                        ({slow: 'Lento', medium: 'Medio', fast: 'Rápido', viral: 'Viral'})[showDetailModal.config!.growthProfile] : showDetailModal.config!.growthProfile}</Text>
                      <Text>Comentarios/min: {showDetailModal.config!.commentsPerMin}</Text>
                      <Text>Regalos: {showDetailModal.config!.giftsEnabled ? 'Activados' : 'Desactivados'}</Text>
                      <Text>IA comentarios: {showDetailModal.config!.aiCommentsEnabled ? 'Activados' : 'Desactivados'}</Text>
                      <Text>Personalidad: {({hype: 'Hype', supportive: 'Apoyo', mixed: 'Mixto'})[showDetailModal.config!.aiPersonality] || showDetailModal.config!.aiPersonality}</Text>
                    </View>
                  </View>
                )}

                {showDetailModal.comments && showDetailModal.comments.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Últimos comentarios ({showDetailModal.comments.length})</Text>
                    <View style={styles.modalComments}>
                      {showDetailModal.comments.slice(-10).map((c, i) => (
                        <View key={i} style={styles.modalComment}>
                          <Text style={styles.modalCommentAuthor}>{c.authorName}</Text>
                          <Text style={styles.modalCommentText}>{c.text}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {showDetailModal.gifts && showDetailModal.gifts.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Regalos ({showDetailModal.gifts.length})</Text>
                    <View style={styles.modalGifts}>
                      {showDetailModal.gifts.slice(-10).map((g, i) => (
                        <View key={i} style={styles.modalGift}>
                          <Text>{g.giftTypeId}: +{g.value}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.modalActionButton} onPress={() => handleShare(showDetailModal!)}>
                    <Text style={styles.modalActionButtonText}>Compartir resumen</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.modalActionButton, styles.modalActionButtonSecondary]} onPress={() => exportSessionJSON(showDetailModal!)}>
                    <Text style={styles.modalActionButtonTextSecondary}>Exportar JSON</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </View>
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
    backgroundColor: '#0D9488',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
    shadowColor: '#0D9488',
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
  sessionCardActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#DBDBDB',
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  actionButtonDanger: {
    borderLeftWidth: 1,
    borderLeftColor: '#DBDBDB',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0D9488',
  },
  actionButtonTextDanger: {
    fontSize: 14,
    fontWeight: '600',
    color: '#B91C1C',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    minHeight: 300,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#DBDBDB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  modalClose: {
    padding: 8,
  },
  modalCloseText: {
    fontSize: 20,
    color: '#8E8E8E',
  },
  modalScroll: {
    maxHeight: '80%',
  },
  modalSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFEF',
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 16,
  },
  modalStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
  },
  modalStat: {
    alignItems: 'center',
    minWidth: 70,
    marginBottom: 12,
  },
  modalStatValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0D9488',
  },
  modalStatLabel: {
    fontSize: 11,
    color: '#8E8E8E',
    textAlign: 'center',
    marginTop: 4,
  },
  modalConfig: {
    gap: 8,
  },
  modalComments: {
    gap: 8,
  },
  modalComment: {
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#DBDBDB',
  },
  modalCommentAuthor: {
    fontWeight: '600',
    fontSize: 13,
    color: '#000',
    marginBottom: 2,
  },
  modalCommentText: {
    fontSize: 13,
    color: '#000',
  },
  modalGifts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalGift: {
    backgroundColor: '#FDF0F4',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
  },
  modalActionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#0D9488',
    alignItems: 'center',
  },
  modalActionButtonSecondary: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DBDBDB',
  },
  modalActionButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  modalActionButtonTextSecondary: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0D9488',
  },
});
