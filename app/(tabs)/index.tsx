'use client';

import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { PlatformCard } from '../../src/components/SimulationComponents';
import { useConfigStore } from '../../src/stores';
import { initDatabase } from '../../src/db';

const PLATFORMS = [
  {
    id: 'ig',
    name: 'instagram',
    displayName: 'Instagram',
    gradient: ['#F58529', '#DD2A7B', '#8134AF', '#515BD4'],
  },
  {
    id: 'tt',
    name: 'tiktok',
    displayName: 'TikTok',
    gradient: ['#00F2EA', '#FF0050'],
  },
  {
    id: 'yt',
    name: 'youtube',
    displayName: 'YouTube',
    gradient: ['#FF0000', '#CC0000'],
  },
  {
    id: 'fb',
    name: 'facebook',
    displayName: 'Facebook',
    gradient: ['#0D6EFD', '#42B72A'],
  },
  {
    id: 'x',
    name: 'x',
    displayName: 'X',
    gradient: ['#FFFFFF', '#1D9BF0', '#000000'],
  },
  {
    id: 'rumble',
    name: 'rumble',
    displayName: 'Rumble',
    gradient: ['#FF6B35', '#004E89'],
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const { loadPresets } = useConfigStore();
  const [initialized, setInitialized] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      try {
        await initDatabase();
        await loadPresets();
        setInitialized(true);
      } catch (error) {
        console.error('Init error:', error);
        Alert.alert('Error', 'No se pudo inicializar la app');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [loadPresets]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0D9488" />
        <Text style={styles.loadingText}>Iniciando instapop...</Text>
      </View>
    );
  }

  const handlePlatformPress = (platformId: string) => {
    router.push(`/config/${platformId}`);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>instapop</Text>
        <Text style={styles.subtitle}>Elige tu escenario</Text>
      </View>

      <View style={styles.platformsList}>
        {PLATFORMS.map((platform) => (
          <PlatformCard
            key={platform.id}
            name={platform.name}
            displayName={platform.displayName}
            gradient={platform.gradient}
            onPress={() => handlePlatformPress(platform.id)}
          />
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Simulación 100% offline · Sin cuentas · Sin internet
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
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 40,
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
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 36,
    fontWeight: '700',
    color: '#000',
    letterSpacing: -0.5,
    backgroundColor: 'transparent',
  },
  subtitle: {
    fontSize: 16,
    color: '#8E8E8E',
    marginTop: 6,
    fontWeight: '400',
  },
  platformsList: {
    gap: 16,
  },
  footer: {
    marginTop: 40,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#EFEFEF',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#8E8E8E',
    textAlign: 'center',
  },
});

