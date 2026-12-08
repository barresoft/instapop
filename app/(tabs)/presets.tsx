'use client';

import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { PresetCard } from '../../src/components/SimulationComponents';
import { useConfigStore } from '../../src/stores';
import { configsRepo } from '../../src/db';
import { initDatabase } from '../../src/db';

export default function PresetsScreen() {
  const router = useRouter();
  const { presets, defaultPreset, loadPresets, loadPreset, deletePreset, setDefaultPreset } = useConfigStore();
  const [initialized, setInitialized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      try {
        await initDatabase();
        await loadPresets();
        setInitialized(true);
      } catch (error) {
        console.error('Init error:', error);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [loadPresets]);

  const handleLoadPreset = async (presetId: string) => {
    await loadPreset(presetId);
    router.push(`/config/ig`);
  };

  const handleDeletePreset = (presetId: string, name: string) => {
    Alert.alert(
      'Eliminar preajuste',
      `¿Eliminar "${name}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: async () => {
          setDeletingId(presetId);
          await deletePreset(presetId);
          setDeletingId(null);
        }},
      ]
    );
  };

  const handleSetDefault = async (presetId: string) => {
    await setDefaultPreset(presetId);
  };

  const handleCreateNew = () => {
    router.push('/config/ig');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Cargando preajustes...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Mis configuraciones</Text>
        <Text style={styles.subtitle}>
          {presets.length} preajuste{presets.length !== 1 ? 's' : ''} guardado{presets.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {presets.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>No hay preajustes guardados</Text>
          <Text style={styles.emptyDescription}>
            Crea tu primera configuración desde la pantalla de inicio
          </Text>
          <TouchableOpacity style={styles.emptyButton} onPress={handleCreateNew}>
            <Text style={styles.emptyButtonText}>Crear configuración</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.presetsList}>
          {presets.map((preset) => (
            <PresetCard
              key={preset.id}
              id={preset.id}
              name={preset.name}
              config={{
                viewersStart: 0,
                growthProfile: 'medium',
                commentsPerMin: 30,
                giftsEnabled: true,
                aiCommentsEnabled: true,
              }}
              isDefault={defaultPreset?.id === preset.id}
              onPress={() => handleLoadPreset(preset.id)}
              onEdit={() => {
                // Navigate to config with this preset loaded
                handleLoadPreset(preset.id);
              }}
              onDelete={() => handleDeletePreset(preset.id, preset.name)}
            />
          ))}
        </View>
      )}

      <View style={styles.createButtonContainer}>
        <TouchableOpacity style={styles.createButton} onPress={handleCreateNew}>
          <Text style={styles.createButtonText}>+ Nueva configuración</Text>
        </TouchableOpacity>
      </View>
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
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
  },
  loadingText: {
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
  presetsList: {
    gap: 12,
  },
  createButtonContainer: {
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#EFEFEF',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DBDBDB',
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0D9488',
  },
});
