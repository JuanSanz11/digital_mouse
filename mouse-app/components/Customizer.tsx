import React from 'react';
import { StyleSheet, Text, View, Modal, TouchableOpacity, ScrollView } from 'react-native';
import * as Haptics from 'expo-haptics';

export type ThemeType = 'cyberpunk' | 'glass' | 'mono' | 'retro' | 'feminine';
export type ShapeType = 'curve' | 'angular' | 'trackball';
export type ClutchType = 'hold' | 'continuous';

interface CustomizerProps {
  visible: boolean;
  onClose: () => void;
  theme: ThemeType;
  setTheme: (t: ThemeType) => void;
  shape: ShapeType;
  setShape: (s: ShapeType) => void;
  clutchMode: ClutchType;
  setClutchMode: (c: ClutchType) => void;
  sensitivity: number;
  setSensitivity: (s: number) => void;
}

export function Customizer({
  visible,
  onClose,
  theme,
  setTheme,
  shape,
  setShape,
  clutchMode,
  setClutchMode,
  sensitivity,
  setSensitivity,
}: CustomizerProps) {

  // Dynamic Theme Colors
  const colors = {
    cyberpunk: {
      primary: '#00ffff',
      secondary: '#ff0066',
      bg: '#0a0a15',
      card: '#0f0f1e',
      border: 'rgba(0, 255, 255, 0.3)',
      text: '#ffffff',
      textMuted: '#a8b0d8',
    },
    glass: {
      primary: '#ff82b7',
      secondary: '#e78bd6',
      bg: '#241322',
      card: 'rgba(255, 230, 240, 0.10)',
      border: 'rgba(231, 139, 214, 0.22)',
      text: '#ffffff',
      textMuted: '#ffffff',
    },
    feminine: {
      primary: '#ff6e9e',
      secondary: '#ffd6e8',
      bg: '#fff7f9',
      card: 'rgba(255,247,250,0.12)',
      border: 'rgba(255, 110, 158, 0.18)',
      text: '#6b4960',
      textMuted: '#9a7a8a',
    },
    mono: {
      primary: '#ffffff',
      secondary: '#888888',
      bg: '#080808',
      card: '#141414',
      border: 'rgba(255, 255, 255, 0.15)',
      text: '#ffffff',
      textMuted: '#aaaaaa',
    },
    retro: {
      primary: '#008080', // Classic Win95 Teal
      secondary: '#808080', // Windows Gray
      bg: '#3a6ea5', // Windows 95 Blue Desktop
      card: '#d4d0c8', // Classic OS Gray Casing
      border: '#ffffff', // Raised edge highlighting
      text: '#000000',
      textMuted: '#1a1a1a',
    }
  };

  const activeColors = colors[theme];

  const triggerFeedback = (type: 'light' | 'medium') => {
    try {
      if (type === 'light') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch (e) {
      // Haptics is safe to fail on simulator
    }
  };

  const handleSensitivityChange = (delta: number) => {
    const newSens = Math.max(0.2, Math.min(3.0, parseFloat((sensitivity + delta).toFixed(1))));
    setSensitivity(newSens);
    triggerFeedback('light');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={[styles.overlay, { backgroundColor: 'rgba(0,0,0,0.85)' }]}>
        <View style={[styles.modalContent, { backgroundColor: activeColors.bg, borderColor: activeColors.border }]}>
          
          <Text style={[styles.title, { color: activeColors.primary }]}>PERSONALIZACIÓN</Text>

          <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.scrollContent}>
            
            {/* Sensitivity Section */}
            <View style={styles.settingGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.settingLabel, { color: activeColors.textMuted }]}>SENSIBILIDAD</Text>
                <Text style={[styles.settingValue, { color: activeColors.primary }]}>{sensitivity.toFixed(1)}x</Text>
              </View>
              <View style={styles.sensitivityRow}>
                <TouchableOpacity 
                  onPress={() => handleSensitivityChange(-0.1)}
                  style={[styles.sensitivityBtn, { backgroundColor: activeColors.card, borderColor: activeColors.border }]}
                >
                  <Text style={[styles.btnText, { color: activeColors.text }]}>-</Text>
                </TouchableOpacity>
                <View style={styles.sensitivityBarContainer}>
                  <View style={[styles.sensitivityBar, { backgroundColor: activeColors.card }]}>
                    <View style={[styles.sensitivityFill, { width: `${(sensitivity / 3.0) * 100}%`, backgroundColor: activeColors.primary }]} />
                  </View>
                </View>
                <TouchableOpacity 
                  onPress={() => handleSensitivityChange(0.1)}
                  style={[styles.sensitivityBtn, { backgroundColor: activeColors.card, borderColor: activeColors.border }]}
                >
                  <Text style={[styles.btnText, { color: activeColors.text }]}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Aesthetic Themes Section */}
            <View style={styles.settingGroup}>
              <Text style={[styles.settingLabel, { color: activeColors.textMuted }]}>TEMA ESTÉTICO</Text>
              <View style={[styles.selectorGrid, { flexWrap: 'wrap' }]}>
                {(['cyberpunk', 'feminine', 'mono', 'retro'] as ThemeType[]).map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => {
                      setTheme(t);
                      triggerFeedback('medium');
                    }}
                    style={[
                      styles.selectorItem, 
                      { backgroundColor: activeColors.card, borderColor: activeColors.border, marginBottom: 8 },
                      theme === t && { borderColor: activeColors.primary, borderWidth: 2 }
                    ]}
                  >
                    <Text style={[styles.selectorText, { color: theme === t ? activeColors.primary : activeColors.text }]}> 
                      {t === 'cyberpunk' ? 'Cyber' : t === 'glass' ? 'Glass' : t === 'feminine' ? 'Moda' : t === 'mono' ? 'Mono' : 'Retro'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Mouse Outline Structure Selection */}
            <View style={styles.settingGroup}>
              <Text style={[styles.settingLabel, { color: activeColors.textMuted }]}>ESTRUCTURA VIRTUAL</Text>
              <View style={styles.selectorGrid}>
                {(['curve', 'angular', 'trackball'] as ShapeType[]).map((s) => (
                  <TouchableOpacity
                    key={s}
                    onPress={() => {
                      setShape(s);
                      triggerFeedback('medium');
                    }}
                    style={[
                      styles.selectorItem, 
                      { backgroundColor: activeColors.card, borderColor: activeColors.border },
                      shape === s && { borderColor: activeColors.primary, borderWidth: 2 }
                    ]}
                  >
                    <Text style={[styles.selectorText, { color: shape === s ? activeColors.primary : activeColors.text }]}>
                      {s === 'curve' ? 'Curva' : s === 'angular' ? 'Stealth' : 'Trackball'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Clutch Control Mode Selection */}
            <View style={styles.settingGroup}>
              <Text style={[styles.settingLabel, { color: activeColors.textMuted }]}>MODO DE EMBRAGUE (CLUTCH)</Text>
              <View style={[styles.selectorGrid]}>
                {(['hold', 'continuous'] as ClutchType[]).map((c) => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => {
                      setClutchMode(c);
                      triggerFeedback('medium');
                    }}
                    style={[
                      styles.selectorItem, 
                      { backgroundColor: activeColors.card, borderColor: activeColors.border, flex: 1 },
                      clutchMode === c && { borderColor: activeColors.primary, borderWidth: 2 }
                    ]}
                  >
                    <Text style={[styles.selectorText, { color: clutchMode === c ? activeColors.primary : activeColors.text }]}>
                      {c === 'hold' ? 'Mantener Pulsado' : 'Continuo'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

          </ScrollView>

          {/* Close & Save CTA */}
          <TouchableOpacity
            onPress={() => {
              onClose();
              triggerFeedback('medium');
            }}
            style={[styles.saveBtn, { backgroundColor: activeColors.primary }]}
          >
            <Text style={styles.saveBtnText}>GUARDAR HUD</Text>
          </TouchableOpacity>

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxHeight: '85%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'System',
    letterSpacing: 2,
    marginBottom: 20,
    textAlign: 'center',
  },
  scrollContainer: {
    width: '100%',
    marginBottom: 20,
  },
  scrollContent: {
    paddingVertical: 10,
  },
  settingGroup: {
    width: '100%',
    marginBottom: 24,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  settingLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  settingValue: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  sensitivityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  sensitivityBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  sensitivityBarContainer: {
    flex: 1,
    marginHorizontal: 15,
    justifyContent: 'center',
  },
  sensitivityBar: {
    height: 6,
    borderRadius: 3,
    width: '100%',
    overflow: 'hidden',
  },
  sensitivityFill: {
    height: '100%',
    borderRadius: 3,
  },
  selectorGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 8,
  },
  selectorItem: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorText: {
    fontSize: 12,
    fontWeight: '600',
  },
  saveBtn: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#000000',
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
});
