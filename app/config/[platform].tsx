'use client';

import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ConfigSlider, ToggleSwitch } from '../../src/components/SimulationComponents';
import { useConfigStore } from '../../src/stores';
import { configsRepo } from '../../src/db';
import { StreamConfig } from '../../src/db/schema';

const GROWTH_PROFILES = [
  { value: 'slow', label: 'Lento', description: 'Crecimiento orgánico suave' },
  { value: 'medium', label: 'Medio', description: 'Crecimiento normal' },
  { value: 'fast', label: 'Rápido', description: 'Crecimiento acelerado' },
  { value: 'viral', label: 'Viral', description: 'Explosión viral simulada' },
];

const AI_PERSONALITIES = [
  { value: 'mixed', label: 'Mixto', description: 'Hype + apoyo equilibrado' },
  { value: 'hype', label: 'Hype', description: 'Comentarios emocionados y virales' },
  { value: 'supportive', label: 'Apoyo', description: 'Comentarios positivos y cálidos' },
];

const PLATFORM_GIFT_DESCRIPTIONS: Record<string, string> = {
  ig: 'Corazones ❤️, fuegos 🔥, estrellas ⭐, coronas 👑, diamantes 💎',
  tt: 'Rosas 🌹, TikTok 🎵, leones 🦁',
  yt: 'Super Chat 💬, Super Sticker 🎉, Membresía ⭐',
  fb: 'Me gusta 👍, me encanta ❤️, estrellas ⭐',
  x: 'Corazones ❤️, cohetes 🚀, diamantes 💎',
  rumble: 'Rumble 💥, relámpagos ⚡, coronas 👑',
};

function getGiftDescription(platform: string): string {
  return PLATFORM_GIFT_DESCRIPTIONS[platform] || PLATFORM_GIFT_DESCRIPTIONS.ig;
}

export default function ConfigScreen() {
  const router = useRouter();
  const { platform } = useLocalSearchParams<{ platform: string }>();
  const { currentConfig, createConfig, updateConfig, saveAsPreset, loadPresets } = useConfigStore();

  const [viewersStart, setViewersStart] = useState(0);
  const [growthProfile, setGrowthProfile] = useState<'slow' | 'medium' | 'fast' | 'viral'>('medium');
  const [commentsPerMin, setCommentsPerMin] = useState(30);
  const [giftsEnabled, setGiftsEnabled] = useState(true);
  const [aiCommentsEnabled, setAiCommentsEnabled] = useState(true);
  const [aiPersonality, setAiPersonality] = useState<'hype' | 'supportive' | 'mixed'>('mixed');
  const [soundOn, setSoundOn] = useState(true);
  const [vibrationOn, setVibrationOn] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPresetDialog, setShowPresetDialog] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [makeDefault, setMakeDefault] = useState(false);

  // Load existing config or create defaults
  useEffect(() => {
    if (currentConfig && currentConfig.platformId === platform) {
      setViewersStart(currentConfig.viewersStart);
      setGrowthProfile(currentConfig.growthProfile);
      setCommentsPerMin(currentConfig.commentsPerMin);
      setGiftsEnabled(Boolean(currentConfig.giftsEnabled));
      setAiCommentsEnabled(Boolean(currentConfig.aiCommentsEnabled));
      setAiPersonality(currentConfig.aiPersonality);
      setSoundOn(Boolean(currentConfig.soundOn));
      setVibrationOn(Boolean(currentConfig.vibrationOn));
    } else {
      // Create default config for this platform
      createDefaultConfig();
    }
  }, [currentConfig, platform]);

  const createDefaultConfig = async () => {
    const config = await createConfig({
      platformId: platform,
      viewersStart: 0,
      growthProfile: 'medium',
      commentsPerMin: 30,
      giftsEnabled: true,
      aiCommentsEnabled: true,
      aiPersonality: 'mixed',
      soundOn: true,
      vibrationOn: true,
    });
    setViewersStart(config.viewersStart);
    setGrowthProfile(config.growthProfile);
    setCommentsPerMin(config.commentsPerMin);
    setGiftsEnabled(Boolean(config.giftsEnabled));
    setAiCommentsEnabled(Boolean(config.aiCommentsEnabled));
    setAiPersonality(config.aiPersonality);
    setSoundOn(Boolean(config.soundOn));
    setVibrationOn(Boolean(config.vibrationOn));
  };

  const handleStart = async () => {
    const config = currentConfig || await createConfig({
      platformId: platform,
      viewersStart,
      growthProfile,
      commentsPerMin,
      giftsEnabled,
      aiCommentsEnabled,
      aiPersonality,
      soundOn,
      vibrationOn,
    });

    if (config) {
      router.push(`/live/${platform}?configId=${config.id}`);
    }
  };

  const handleSavePreset = async () => {
    if (!presetName.trim()) {
      Alert.alert('Nombre requerido', 'Introduce un nombre para la configuración');
      return;
    }

    const config = currentConfig || await updateOrCreateConfig();
    if (!config) return;

    try {
      setSaving(true);
      await saveAsPreset(presetName.trim(), config.id, makeDefault);
      await loadPresets();
      setShowPresetDialog(false);
      setPresetName('');
      setMakeDefault(false);
      Alert.alert('Guardado', 'Configuración guardada como preajuste');
    } catch (error) {
      console.error('Save preset error:', error);
      Alert.alert('Error', 'No se pudo guardar el preajuste');
    } finally {
      setSaving(false);
    }
  };

  const updateOrCreateConfig = async (): Promise<StreamConfig | null> => {
    if (currentConfig) {
      return updateConfig(currentConfig.id, {
        viewersStart,
        growthProfile,
        commentsPerMin,
        giftsEnabled,
        aiCommentsEnabled,
        aiPersonality,
        soundOn,
        vibrationOn,
      });
    } else {
      return createConfig({
        platformId: platform,
        viewersStart,
        growthProfile,
        commentsPerMin,
        giftsEnabled,
        aiCommentsEnabled,
        aiPersonality,
        soundOn,
        vibrationOn,
      });
    }
  };

  const handleSaveAndStart = async () => {
    await updateOrCreateConfig();
    handleStart();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>Configurar {platform.toUpperCase()}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Audiencia inicial</Text>
          <ConfigSlider
            label="Espectadores al inicio"
            value={viewersStart}
            min={0}
            max={10000}
            step={100}
            onChange={setViewersStart}
            format={(v) => v.toLocaleString()}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Perfil de crecimiento</Text>
          <View style={styles.profileOptions}>
            {GROWTH_PROFILES.map((profile) => (
              <TouchableOpacity
                key={profile.value}
                style={[
                  styles.profileOption,
                  growthProfile === profile.value && styles.profileOptionSelected,
                ]}
                onPress={() => setGrowthProfile(profile.value as any)}
              >
                <Text style={[
                  styles.profileOptionLabel,
                  growthProfile === profile.value && styles.profileOptionLabelSelected,
                ]}>
                  {profile.label}
                </Text>
                <Text style={[
                  styles.profileOptionDesc,
                  growthProfile === profile.value && styles.profileOptionDescSelected,
                ]}>
                  {profile.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Interacción</Text>
          <ConfigSlider
            label="Comentarios por minuto"
            value={commentsPerMin}
            min={5}
            max={200}
            step={5}
            onChange={setCommentsPerMin}
            format={(v) => `${v}/min`}
          />
          <ToggleSwitch
            label="Regalos animados"
            value={giftsEnabled}
            onChange={setGiftsEnabled}
            description={getGiftDescription(platform)}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Comentarios IA</Text>
          <ToggleSwitch
            label="Comentarios automáticos"
            value={aiCommentsEnabled}
            onChange={setAiCommentsEnabled}
            description="Genera comentarios en español automáticamente"
          />
          {aiCommentsEnabled && (
            <View style={styles.personalityOptions}>
              {AI_PERSONALITIES.map((pers) => (
                <TouchableOpacity
                  key={pers.value}
                  style={[
                    styles.personalityOption,
                    aiPersonality === pers.value && styles.personalityOptionSelected,
                  ]}
                  onPress={() => setAiPersonality(pers.value as any)}
                >
                  <Text style={[
                    styles.personalityOptionLabel,
                    aiPersonality === pers.value && styles.personalityOptionLabelSelected,
                  ]}>
                    {pers.label}
                  </Text>
                  <Text style={[
                    styles.personalityOptionDesc,
                    aiPersonality === pers.value && styles.personalityOptionDescSelected,
                  ]}>
                    {pers.description}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Feedback</Text>
          <ToggleSwitch
            label="Sonidos"
            value={soundOn}
            onChange={setSoundOn}
            description="Efectos de sonido en regalos y hitos"
          />
          <ToggleSwitch
            label="Vibración"
            value={vibrationOn}
            onChange={setVibrationOn}
            description="Haptics en regalos y nuevos hitos de espectadores"
          />
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.actionButtonSecondary]}
            onPress={() => setShowPresetDialog(true)}
            disabled={saving}
          >
            <Text style={styles.actionButtonText}>Guardar preajuste</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleSaveAndStart}
            disabled={saving}
          >
            <Text style={styles.actionButtonText}>
              {saving ? 'Guardando...' : 'Iniciar simulación'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {showPresetDialog && (
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Guardar como preajuste</Text>
            <Text style={styles.modalDescription}>
              Dale un nombre a esta configuración para usarla después
            </Text>
            <View style={styles.modalInputContainer}>
              <Text style={styles.modalInputLabel}>Nombre</Text>
              <TextInput
                style={styles.modalInput}
                value={presetName}
                onChangeText={setPresetName}
                placeholder="ej. 'Práctica noche', 'Viral TikTok'..."
                autoFocus
                maxLength={30}
              />
            </View>
            <View style={styles.modalCheckbox}>
              <TouchableOpacity onPress={() => setMakeDefault(!makeDefault)}>
                <View style={[
                  styles.checkbox,
                  makeDefault && styles.checkboxChecked,
                ]}>
                  {makeDefault && <Text style={styles.checkboxCheck}>✓</Text>}
                </View>
                <Text style={styles.checkboxLabel}>
                  Usar como preajuste por defecto
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalButtonCancel}
                onPress={() => setShowPresetDialog(false)}
              >
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalButtonConfirm}
                onPress={handleSavePreset}
                disabled={saving || !presetName.trim()}
              >
                <Text style={styles.modalButtonText}>
                  {saving ? 'Guardando...' : 'Guardar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

// Need to import TextInput
import { TextInput } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 24,
    color: '#000',
  },
  screenTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: '600',
    color: '#000',
    textAlign: 'center',
    marginLeft: -22,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#DBDBDB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 16,
  },
  profileOptions: {
    gap: 8,
  },
  profileOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#FAFAFA',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DBDBDB',
  },
  profileOptionSelected: {
    borderColor: '#0D9488',
    backgroundColor: '#F0FDFA',
  },
  profileOptionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
  },
  profileOptionLabelSelected: {
    color: '#0D9488',
  },
  profileOptionDesc: {
    fontSize: 13,
    color: '#8E8E8E',
  },
  profileOptionDescSelected: {
    color: '#0D9488',
  },
  personalityOptions: {
    marginTop: 8,
    gap: 8,
  },
  personalityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#FAFAFA',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DBDBDB',
  },
  personalityOptionSelected: {
    borderColor: '#0D9488',
    backgroundColor: '#F0FDFA',
  },
  personalityOptionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  personalityOptionLabelSelected: {
    color: '#0D9488',
  },
  personalityOptionDesc: {
    fontSize: 12,
    color: '#8E8E8E',
  },
  personalityOptionDescSelected: {
    color: '#0D9488',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    paddingHorizontal: 4,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#0D9488',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButtonSecondary: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DBDBDB',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 20,
    zIndex: 1000,
  },
  modal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 14,
    color: '#8E8E8E',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalInputContainer: {
    marginBottom: 16,
  },
  modalInputLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#000',
    marginBottom: 8,
  },
  modalInput: {
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#DBDBDB',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#000',
  },
  modalCheckbox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#DBDBDB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  checkboxChecked: {
    backgroundColor: '#0D9488',
    borderColor: '#0D9488',
  },
  checkboxCheck: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  checkboxLabel: {
    fontSize: 14,
    color: '#000',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButtonCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DBDBDB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonConfirm: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#0D9488',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
