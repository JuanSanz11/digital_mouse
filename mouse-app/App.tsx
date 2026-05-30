import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator,
  StatusBar,
  SafeAreaView
} from 'react-native';
import { Gyroscope } from 'expo-sensors';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';

import { useMouseSocket } from './hooks/useMouseSocket';
import { VirtualMouse } from './components/VirtualMouse';
import { Customizer, ThemeType, ShapeType, ClutchType } from './components/Customizer';

export default function App() {
  // --- Personalization States ---
  const [theme, setTheme] = useState<ThemeType>('retro');
  const [shape, setShape] = useState<ShapeType>('curve');
  const [clutchMode, setClutchMode] = useState<ClutchType>('hold');
  const [sensitivity, setSensitivity] = useState<number>(1.0);
  const [trackingMode, setTrackingMode] = useState<'gyro' | 'trackpad' | 'optical'>('trackpad');
  
  // --- Interaction States ---
  const [ipInput, setIpInput] = useState('');
  const [isClutchPressed, setIsClutchPressed] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);

  // --- WebSocket Controller ---
  const { connect, disconnect, status, ipAddress, sendCommand } = useMouseSocket();

  // --- Expo Camera Permission ---
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  // --- Gyroscope Sensors Subscription ---
  useEffect(() => {
    let subscription: any = null;

    // We track movements in Gyro mode OR in Mesa (Optical) mode when clutch is active (pressed)
    if (status === 'connected' && (trackingMode === 'gyro' || trackingMode === 'optical') && isClutchPressed) {
      Gyroscope.setUpdateInterval(16); // 16ms interval matches ~60fps
      
      subscription = Gyroscope.addListener((gyroData) => {
        const { x, y } = gyroData;
        
        const deadzone = trackingMode === 'optical' ? 0.02 : 0.04; // Smaller deadzone for optical/dark surfaces
        let dx = 0;
        let dy = 0;

        if (trackingMode === 'optical') {
          // Traditional Mouse (Mesa) Mode:
          // Enhanced sensitivity for dark surfaces - amplify flat desk slides
          // Higher gain for better dark surface tracking
          dx = y * 3.8; 
          dy = x * 3.8;
        } else {
          // Air Mouse (Giroscopio) Mode:
          dx = y; 
          dy = x; 
        }

        if (Math.abs(dx) < deadzone) dx = 0;
        if (Math.abs(dy) < deadzone) dy = 0;

        if (dx !== 0 || dy !== 0) {
          sendCommand({
            type: 'move',
            dx: dx * sensitivity * 16.5,
            dy: dy * sensitivity * 16.5
          });
        }
      });
    }

    return () => {
      if (subscription) {
        subscription.remove();
      }
    };
  }, [status, trackingMode, isClutchPressed, sensitivity, sendCommand]);

  // Handle Clutch defaults when changing Modes
  useEffect(() => {
    if (clutchMode === 'continuous') {
      setIsClutchPressed(true);
    } else {
      setIsClutchPressed(false);
    }
  }, [clutchMode]);

  // Request camera permissions if the user selects camera mode
  const handleTrackingModeChange = async (mode: 'gyro' | 'camera') => {
    if (mode === 'camera') {
      if (!cameraPermission || !cameraPermission.granted) {
        const result = await requestCameraPermission();
        if (!result.granted) {
          alert('Se requiere acceso a la cámara para el modo Flujo Óptico.');
          return;
        }
      }
    }
    setTrackingMode(mode);
  };

  const handleConnect = () => {
    if (!ipInput.trim()) return;
    connect(ipInput.trim());
  };

  // --- Theme Color Definitions ---
  const themes = {
    cyberpunk: {
      bg: '#0a0a15',
      primary: '#00ffff',
      secondary: '#ff0066',
      cardBg: 'rgba(10, 10, 26, 0.9)',
      borderColor: 'rgba(0, 255, 255, 0.3)',
      text: '#ffffff',
      textMuted: '#a8b0d8',
    },
    glass: {
      bg: '#1a0f1f',
      primary: '#ff69b4',
      secondary: '#d946ef',
      cardBg: 'rgba(255, 182, 193, 0.1)',
      borderColor: 'rgba(255, 105, 180, 0.25)',
      text: '#ffffff',
      textMuted: '#ffffff',
    },
    mono: {
      bg: '#080808',
      primary: '#ffffff',
      secondary: '#888888',
      cardBg: '#141414',
      borderColor: 'rgba(255, 255, 255, 0.15)',
      text: '#ffffff',
      textMuted: '#aaaaaa',
    },
    retro: {
      bg: '#3a6ea5',
      primary: '#000080',
      secondary: '#800080',
      cardBg: '#dfdfdf',
      borderColor: '#808080',
      text: '#000000',
      textMuted: '#1a1a1a',
    }
  };

  const activeColors = themes[theme];

  return (
    <View style={[styles.container, { backgroundColor: activeColors.bg }]}>
      <ExpoStatusBar style="light" />
      
      {/* Sci-Fi Camera Background for holographic feeling */}
      {trackingMode === 'optical' && cameraPermission?.granted && (
        <CameraView 
          style={[StyleSheet.absoluteFillObject, { opacity: 0.15 }]} 
          facing="back"
          mute
        />
      )}

      {/* Cyberpunk 3D Grid Background */}
      {theme === 'cyberpunk' && (
        <View style={[StyleSheet.absoluteFillObject, styles.cyberpunkBg]} pointerEvents="none">
          <View style={styles.gridContainer}>
            {Array.from({ length: 15 }).map((_, row) => (
              <View key={`row-${row}`} style={styles.gridRow}>
                {Array.from({ length: 8 }).map((_, col) => (
                  <View
                    key={`cell-${row}-${col}`}
                    style={[
                      styles.gridCell,
                      {
                        opacity: 0.1 + (row * 0.02),
                        borderColor: `rgba(0, 255, 255, ${0.15 + row * 0.02})`,
                      },
                    ]}
                  />
                ))}
              </View>
            ))}
          </View>
          <View style={styles.perspectiveLines}>
            {Array.from({ length: 6 }).map((_, i) => (
              <View
                key={`line-${i}`}
                style={[
                  styles.perspectiveLine,
                  {
                    top: `${i * 18}%`,
                    opacity: 0.15 - i * 0.02,
                  },
                ]}
              />
            ))}
          </View>
        </View>
      )}

      {/* Grid Pattern and HUD elements */}
      <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
        <View style={[styles.hudOverlay, { borderColor: activeColors.borderColor }]}>
          <View style={styles.hudHeader}>
            <View style={[styles.hudCorner, styles.hudTL, { borderColor: activeColors.primary }]} />
            <View style={[styles.hudCorner, styles.hudTR, { borderColor: activeColors.primary }]} />
          </View>
          <View style={styles.hudFooter}>
            <View style={[styles.hudCorner, styles.hudBL, { borderColor: activeColors.primary }]} />
            <View style={[styles.hudCorner, styles.hudBR, { borderColor: activeColors.primary }]} />
          </View>
        </View>
      </View>

      <SafeAreaView style={styles.safeArea}>
        
        {/* Header Dashboard */}
        <View style={styles.header}>
          <Text style={[styles.logo, { textShadowColor: activeColors.primary }]}>DIGITAL MOUSE</Text>
          <View style={[
            styles.badge, 
            status === 'connected' ? styles.badgeConnected : status === 'connecting' ? styles.badgeConnecting : styles.badgeDisconnected
          ]}>
            <Text style={styles.badgeText}>
              {status === 'connected' ? 'CONECTADO' : status === 'connecting' ? 'CONECTANDO...' : 'DESCONECTADO'}
            </Text>
          </View>
        </View>

        {/* IP CONNECTION OVERLAY PANEL (Only visible when disconnected/connecting to simplify UI) */}
        {status !== 'connected' ? (
          <View style={styles.centerPanel}>
            <View style={[styles.connectCard, { backgroundColor: activeColors.cardBg, borderColor: activeColors.borderColor }]}>
              <Text style={[styles.cardTitle, { color: activeColors.primary }]}>VINCULAR SERVIDOR</Text>
              <Text style={[styles.cardDesc, { color: activeColors.textMuted }]}>
                Ingresa la dirección IP que se muestra en la terminal de tu computadora.
              </Text>
              
              <TextInput
                style={[styles.ipInput, { borderColor: activeColors.borderColor, color: activeColors.text, backgroundColor: 'rgba(0,0,0,0.3)' }]}
                placeholder="Ej: 192.168.1.15"
                placeholderTextColor={activeColors.textMuted}
                value={ipInput}
                onChangeText={(text) => setIpInput(text.replace(/,/g, '.'))}
                keyboardType="numbers-and-punctuation"
                autoCapitalize="none"
                autoCorrect={false}
              />

              <TouchableOpacity 
                onPress={handleConnect}
                disabled={status === 'connecting'}
                style={[styles.connectBtn, { backgroundColor: activeColors.primary }]}
              >
                {status === 'connecting' ? (
                  <ActivityIndicator size="small" color="#000000" />
                ) : (
                  <Text style={styles.connectBtnText}>CONECTAR HUD</Text>
                )}
              </TouchableOpacity>

              {status === 'connecting' && (
                <TouchableOpacity onPress={disconnect} style={styles.cancelBtn}>
                  <Text style={[styles.cancelBtnText, { color: activeColors.secondary }]}>Cancelar</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ) : (
          /* ACTUAL MOUSE INTERFACE AREA (Visible when successfully connected) */
          <View style={styles.mainConsole}>
            <VirtualMouse
              theme={theme}
              shape={shape}
              clutchMode={clutchMode}
              sensitivity={sensitivity}
              sendCommand={sendCommand}
              isClutchPressed={isClutchPressed}
              setIsClutchPressed={setIsClutchPressed}
              trackingMode={trackingMode}
            />
          </View>
        )}

        {/* Footer controls (Only accessible once connected to avoid clutter) */}
        {status === 'connected' && (
          <View style={styles.footer}>
            <View style={styles.row}>
              <TouchableOpacity 
                onPress={() => setTrackingMode('gyro')}
                style={[styles.glassBtn, styles.flexBtn, trackingMode === 'gyro' && { borderColor: activeColors.primary, borderWidth: 1 }]}
              >
                <Text style={[styles.btnLabel, { color: trackingMode === 'gyro' ? activeColors.primary : activeColors.textMuted, fontSize: 9 }]}>
                  🌐 Giro
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                onPress={() => setTrackingMode('trackpad')}
                style={[styles.glassBtn, styles.flexBtn, trackingMode === 'trackpad' && { borderColor: activeColors.primary, borderWidth: 1 }]}
              >
                <Text style={[styles.btnLabel, { color: trackingMode === 'trackpad' ? activeColors.primary : activeColors.textMuted, fontSize: 9 }]}>
                  💻 Trackpad
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={async () => {
                  if (!cameraPermission || !cameraPermission.granted) {
                    const result = await requestCameraPermission();
                    if (!result.granted) {
                      alert('Se requiere acceso a la cámara para el fondo HUD del modo Mesa.');
                      return;
                    }
                  }
                  setTrackingMode('optical');
                }}
                style={[styles.glassBtn, styles.flexBtn, trackingMode === 'optical' && { borderColor: activeColors.primary, borderWidth: 1 }]}
              >
                <Text style={[styles.btnLabel, { color: trackingMode === 'optical' ? activeColors.primary : activeColors.textMuted, fontSize: 9 }]}>
                  📷 Mesa
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.row}>
              <TouchableOpacity 
                onPress={() => setSettingsVisible(true)}
                style={[styles.glassBtn, styles.flexBtn]}
              >
                <Text style={[styles.btnLabel, { color: '#ffffff' }]}>
                  ⚙️ Personalizar
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

      </SafeAreaView>

      {/* Settings Customizer Modal */}
      <Customizer
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
        theme={theme}
        setTheme={setTheme}
        shape={shape}
        setShape={setShape}
        clutchMode={clutchMode}
        setClutchMode={setClutchMode}
        sensitivity={sensitivity}
        setSensitivity={setSensitivity}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#05060f',
  },
  cyberpunkBg: {
    backgroundColor: '#0a0a15',
  },
  gridContainer: {
    flex: 1,
    width: '100%',
  },
  gridRow: {
    flex: 1,
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 255, 255, 0.1)',
  },
  gridCell: {
    flex: 1,
    borderRightWidth: 1,
  },
  perspectiveLines: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  perspectiveLine: {
    width: '100%',
    height: 2,
    backgroundColor: 'rgba(0, 255, 255, 0.2)',
    position: 'absolute',
  },
  safeArea: {
    flex: 1,
    position: 'relative',
    zIndex: 10,
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  hudOverlay: {
    flex: 1,
    margin: 15,
    borderWidth: 1,
    borderRadius: 16,
    opacity: 0.3,
    justifyContent: 'space-between',
    pointerEvents: 'none',
  },
  hudHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: 20,
    width: '100%',
  },
  hudFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: 20,
    width: '100%',
  },
  hudCorner: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderWidth: 2,
  },
  hudTL: { top: -2, left: -2, borderRightWidth: 0, borderBottomWidth: 0 },
  hudTR: { top: -2, right: -2, borderLeftWidth: 0, borderBottomWidth: 0 },
  hudBL: { bottom: -2, left: -2, borderRightWidth: 0, borderTopWidth: 0 },
  hudBR: { bottom: -2, right: -2, borderLeftWidth: 0, borderTopWidth: 0 },
  
  header: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 15 : 20,
    paddingBottom: 10,
    zIndex: 10,
  },
  logo: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'System',
    color: '#ffffff',
    letterSpacing: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeConnected: {
    backgroundColor: 'rgba(0, 255, 127, 0.1)',
    borderColor: 'rgba(0, 255, 127, 0.3)',
  },
  badgeConnecting: {
    backgroundColor: 'rgba(255, 165, 0, 0.1)',
    borderColor: 'rgba(255, 165, 0, 0.3)',
  },
  badgeDisconnected: {
    backgroundColor: 'rgba(255, 51, 102, 0.1)',
    borderColor: 'rgba(255, 51, 102, 0.3)',
  },
  badgeText: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: 1,
  },
  
  centerPanel: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 30,
  },
  connectCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 10,
    textAlign: 'center',
  },
  cardDesc: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 18,
  },
  ipInput: {
    width: '100%',
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 15,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  connectBtn: {
    width: '100%',
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  connectBtnText: {
    color: '#000000',
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  cancelBtn: {
    marginTop: 15,
    alignSelf: 'center',
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },

  mainConsole: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    paddingVertical: 15,
  },

  footer: {
    width: '100%',
    paddingHorizontal: 25,
    paddingBottom: 25,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 12,
  },
  glassBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  flexBtn: {
    flex: 1,
  },
  btnLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
});
