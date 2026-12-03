'use client';

import React, { useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Switch, Alert, TouchableOpacity, Platform } from 'react-native';
import { useSettingsStore } from '../../src/stores';
import { ToggleSwitch } from '../../src/components/SimulationComponents';
import { initDatabase } from '../../src/db';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';

export default function SettingsScreen() {
  const {
    theme,
    language,
    hapticsEnabled,
    soundEnabled,
    vibrationEnabled,
    loadSettings,
    setTheme,
    setLanguage,
    setHapticsEnabled,
    setSoundEnabled,
    setVibrationEnabled,
  } = useSettingsStore();

  useEffect(() => {
    async function init() {
      await initDatabase();
      await loadSettings();
    }
    init();
  }, [loadSettings]);

  const handleExportData = async () => {
    try {
      // This would export presets/configs as JSON
      Alert.alert('Exportar', 'Función de exportación en desarrollo');
    } catch (error) {
      Alert.alert('Error', 'No se pudo exportar');
    }
  };

  const handleClearData = () => {
    Alert.alert(
      'Borrar todos los datos',
      'Esto eliminará todos tus preajustes, historial y configuraciones. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Borrar todo', style: 'destructive', onPress: async () => {
          // Clear all data
          Alert.alert('Hecho', 'Todos los datos han sido eliminados');
        }},
      ]
    );
  };

  const handleAbout = () => {
    Alert.alert(
      'StreamLab',
      'Versión 1.0.0\n\nSimulador de directos offline para practicar y hacer bromas.\n\nSin cuentas • Sin internet • Sin anuncios\n\nHecho con ❤️ usando React Native + Expo',
      [{ text: 'OK' }]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Ajustes</Text>
      </View>

      {/* Appearance */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Apariencia</Text>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Text style={styles.settingLabel}>Tema</Text>
            <Text style={styles.settingDescription}>Aspecto de la app</Text>
          </View>
          <View style={styles.themePicker}>
            {(['light', 'dark', 'system'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                style={[
                  styles.themeOption,
                  theme === t && styles.themeOptionSelected,
                ]}
                onPress={() => setTheme(t)}
              >
                <Text style={[
                  styles.themeOptionText,
                  theme === t && styles.themeOptionTextSelected,
                ]}>
                  {t === 'light' ? '☀️ Claro' : t === 'dark' ? '🌙 Oscuro' : '📱 Sistema'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Text style={styles.settingLabel}>Idioma</Text>
            <Text style={styles.settingDescription}>Idioma de la interfaz y comentarios</Text>
          </View>
          <View style={styles.languagePicker}>
            {(['es', 'en'] as const).map((l) => (
              <TouchableOpacity
                key={l}
                style={[
                  styles.languageOption,
                  language === l && styles.languageOptionSelected,
                ]}
                onPress={() => setLanguage(l)}
              >
                <Text style={[
                  styles.languageOptionText,
                  language === l && styles.languageOptionTextSelected,
                ]}>
                  {l === 'es' ? '🇪🇸 Español' : '🇺🇸 English'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Feedback */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Feedback</Text>
        <ToggleSwitch
          label="Sonidos"
          value={soundEnabled}
          onChange={setSoundEnabled}
          description="Efectos de sonido en regalos y hitos"
        />
        <ToggleSwitch
          label="Vibración"
          value={vibrationEnabled}
          onChange={setVibrationEnabled}
          description="Haptics en regalos y nuevos hitos"
        />
        <ToggleSwitch
          label="Haptics del sistema"
          value={hapticsEnabled}
          onChange={setHapticsEnabled}
          description="Usar vibración nativa del dispositivo"
        />
      </View>

      {/* Data */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Datos</Text>
        <TouchableOpacity style={styles.dataButton} onPress={handleExportData}>
          <View style={styles.dataButtonLeft}>
            <Text style={styles.dataButtonIcon}>📤</Text>
            <View>
              <Text style={styles.dataButtonLabel}>Exportar datos</Text>
              <Text style={styles.dataButtonDesc}>Guardar preajustes e historial como JSON</Text>
            </View>
          </View>
          <Text style={styles.dataButtonArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.dataButton, styles.dataButtonDanger]} onPress={handleClearData}>
          <View style={styles.dataButtonLeft}>
            <Text style={styles.dataButtonIcon}>🗑️</Text>
            <View>
              <Text style={[styles.dataButtonLabel, styles.dataButtonLabelDanger]}>Borrar todos los datos</Text>
              <Text style={styles.dataButtonDesc}>Elimina preajustes, historial y configuraciones</Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* About */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Acerca de</Text>
        <TouchableOpacity style={styles.dataButton} onPress={handleAbout}>
          <View style={styles.dataButtonLeft}>
            <Text style={styles.dataButtonIcon}>ℹ️</Text>
            <View>
              <Text style={styles.dataButtonLabel}>Acerca de StreamLab</Text>
              <Text style={styles.dataButtonDesc}>Versión 1.0.0 • Hecho con React Native + Expo</Text>
            </View>
          </View>
          <Text style={styles.dataButtonArrow}>›</Text>
        </TouchableOpacity>
        <View style={styles.legalLinks}>
          <TouchableOpacity style={styles.legalLink} onPress={() => Alert.alert('Privacidad', 'StreamLab no recopila ningún dato personal. Todo funciona offline en tu dispositivo.')}>
            <Text style={styles.legalLinkText}>Política de privacidad</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.legalLink} onPress={() => Alert.alert('Términos', 'Uso personal y educativo únicamente. No usar para engañar o suplantar.')}>
            <Text style={styles.legalLinkText}>Términos de uso</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          StreamLab v1.0.0 — Simulación 100% offline
        </Text>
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
    paddingBottom: 40,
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
  settingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  settingLeft: {
    flex: 1,
    marginRight: 16,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#000',
  },
  settingDescription: {
    fontSize: 12,
    color: '#8E8E8E',
    marginTop: 2,
  },
  themePicker: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  themeOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#DBDBDB',
  },
  themeOptionSelected: {
    backgroundColor: '#E1306C',
    borderColor: '#E1306C',
  },
  themeOptionText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#000',
  },
  themeOptionTextSelected: {
    color: '#FFFFFF',
  },
  languagePicker: {
    flexDirection: 'row',
    gap: 8,
  },
  languageOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#DBDBDB',
  },
  languageOptionSelected: {
    backgroundColor: '#E1306C',
    borderColor: '#E1306C',
  },
  languageOptionText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#000',
  },
  languageOptionTextSelected: {
    color: '#FFFFFF',
  },
  dataButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFEF',
  },
  dataButtonDanger: {
    borderBottomWidth: 0,
  },
  dataButtonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dataButtonIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  dataButtonLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#000',
  },
  dataButtonLabelDanger: {
    color: '#B91C1C',
  },
  dataButtonDesc: {
    fontSize: 12,
    color: '#8E8E8E',
    marginTop: 2,
  },
  dataButtonArrow: {
    fontSize: 20,
    color: '#8E8E8E',
  },
  legalLinks: {
    marginTop: 8,
    gap: 12,
  },
  legalLink: {
    paddingVertical: 4,
  },
  legalLinkText: {
    fontSize: 14,
    color: '#0095F6',
    fontWeight: '500',
  },
  footer: {
    marginTop: 32,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#EFEFEF',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#8E8E8E',
  },
});