import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator,
  StatusBar,
  SafeAreaView,
  LogBox,
  Animated,
} from 'react-native';
import { Gyroscope } from 'expo-sensors';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';

import { useMouseConnection } from './hooks/useMouseConnection';
import { VirtualMouse } from './components/VirtualMouse';
import { Customizer, ThemeType, ShapeType, ClutchType } from './components/Customizer';

LogBox.ignoreAllLogs();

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
  const [showKeyboard, setShowKeyboard] = useState(false);

  // --- Unified Connection Controller ---
  const { connect, disconnect, status, ipAddress, sendCommand } = useMouseConnection();

  // --- Expo Camera Permission ---
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  // --- Psychedelic Background Animation Values ---
  const anim1X = useRef(new Animated.Value(0)).current;
  const anim1Y = useRef(new Animated.Value(0)).current;
  const anim2X = useRef(new Animated.Value(0)).current;
  const anim2Y = useRef(new Animated.Value(0)).current;
  const animScale = useRef(new Animated.Value(1)).current;

  // --- Background Psychedelic Animation Loop ---
  useEffect(() => {
    const duration = 12000;
    
    // Smooth infinite random-walk movement loops
    const move1 = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(anim1X, { toValue: 1, duration: duration, useNativeDriver: true }),
          Animated.timing(anim1Y, { toValue: 0.5, duration: duration * 0.8, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(anim1X, { toValue: 0.5, duration: duration * 1.2, useNativeDriver: true }),
          Animated.timing(anim1Y, { toValue: 1, duration: duration, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(anim1X, { toValue: 0, duration: duration * 0.9, useNativeDriver: true }),
          Animated.timing(anim1Y, { toValue: 0, duration: duration * 1.1, useNativeDriver: true }),
        ]),
      ])
    );

    const move2 = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(anim2X, { toValue: 1, duration: duration * 1.1, useNativeDriver: true }),
          Animated.timing(anim2Y, { toValue: 0.2, duration: duration * 0.9, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(anim2X, { toValue: 0.3, duration: duration * 0.8, useNativeDriver: true }),
          Animated.timing(anim2Y, { toValue: 0.8, duration: duration * 1.3, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(anim2X, { toValue: 0, duration: duration * 1.2, useNativeDriver: true }),
          Animated.timing(anim2Y, { toValue: 0, duration: duration * 1.0, useNativeDriver: true }),
        ]),
      ])
    );

    const scaleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(animScale, { toValue: 1.35, duration: 5000, useNativeDriver: true }),
        Animated.timing(animScale, { toValue: 0.75, duration: 6000, useNativeDriver: true }),
        Animated.timing(animScale, { toValue: 1, duration: 5000, useNativeDriver: true }),
      ])
    );

    if (status !== 'connected') {
      move1.start();
      move2.start();
      scaleLoop.start();
    } else {
      move1.stop();
      move2.stop();
      scaleLoop.stop();
    }

    return () => {
      move1.stop();
      move2.stop();
      scaleLoop.stop();
    };
  }, [status]);

  const translateX1 = anim1X.interpolate({
    inputRange: [0, 1],
    outputRange: [-60, 160],
  });
  const translateY1 = anim1Y.interpolate({
    inputRange: [0, 1],
    outputRange: [-80, 220],
  });

  const translateX2 = anim2X.interpolate({
    inputRange: [0, 1],
    outputRange: [180, -80],
  });
  const translateY2 = anim2Y.interpolate({
    inputRange: [0, 1],
    outputRange: [280, -40],
  });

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
  const handleTrackingModeChange = async (targetMode: 'gyro' | 'optical') => {
    if (targetMode === 'optical') {
      if (!cameraPermission || !cameraPermission.granted) {
        const result = await requestCameraPermission();
        if (!result.granted) {
          alert('Se requiere acceso a la cámara para el modo Flujo Óptico.');
          return;
        }
      }
    }
    setTrackingMode(targetMode);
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
    feminine: {
      bg: '#fff7f9',
      primary: '#d84b7d', // Darker pink for much better contrast
      secondary: '#ffccd8', // Lighter soft pink
      cardBg: 'rgba(255, 230, 238, 0.35)', // slightly less transparent card bg
      borderColor: 'rgba(216, 75, 125, 0.35)', // more visible pink border
      text: '#2d1424', // Dark berry for high text contrast
      textMuted: '#5a3b4e', // Medium-dark berry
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

  const homeColors = {
    bg: '#05020c',
    primary: '#ff007f', // neon pink
    secondary: '#00f6ff', // neon cyan
    cardBg: 'rgba(15, 8, 28, 0.72)',
    borderColor: 'rgba(255, 0, 127, 0.35)',
    text: '#ffffff',
    textMuted: '#a8a2b5',
  };

  const isConnected = status === 'connected';
  const activeColors = isConnected ? themes[theme] : homeColors;

  // Returns '#ffffff' or '#000000' depending on whether the background is dark or light
  const getContrastText = (hexColor: string): string => {
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.5 ? '#000000' : '#ffffff';
  };

  const primaryTextColor = getContrastText(activeColors.primary);

  const getBadgeTextColor = () => {
    const isLightTheme = theme === 'feminine' || theme === 'retro';
    if (isLightTheme) {
      return status === 'connected' ? '#007030' : status === 'connecting' ? '#a66000' : '#cc0033';
    }
    return '#ffffff';
  };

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
      {isConnected && theme === 'cyberpunk' && (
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

      {/* Psychedelic Neon Blobs Background for Home Screen */}
      {!isConnected && (
        <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
          <Animated.View style={[
            styles.glowBlob,
            {
              backgroundColor: '#ff007f', // Fluorescent pink
              transform: [
                { translateX: translateX1 },
                { translateY: translateY1 },
                { scale: animScale }
              ],
              shadowColor: '#ff007f',
            }
          ]} />
          
          <Animated.View style={[
            styles.glowBlob,
            {
              backgroundColor: '#00f6ff', // Fluorescent cyan
              transform: [
                { translateX: translateX2 },
                { translateY: translateY2 },
                { scale: animScale }
              ],
              shadowColor: '#00f6ff',
            }
          ]} />

          <Animated.View style={[
            styles.glowBlob,
            {
              backgroundColor: '#39ff14', // Fluorescent lime
              transform: [
                { translateX: anim1Y.interpolate({ inputRange: [0, 1], outputRange: [80, -60] }) },
                { translateY: anim2X.interpolate({ inputRange: [0, 1], outputRange: [-120, 120] }) },
                { scale: animScale.interpolate({ inputRange: [0.75, 1.35], outputRange: [1.2, 0.8] }) }
              ],
              shadowColor: '#39ff14',
              width: 160,
              height: 160,
              borderRadius: 80,
              opacity: 0.14,
            }
          ]} />

          <Animated.View style={[
            styles.glowBlob,
            {
              backgroundColor: '#9d00ff', // Fluorescent purple
              transform: [
                { translateX: anim2Y.interpolate({ inputRange: [0, 1], outputRange: [-100, 140] }) },
                { translateY: anim1X.interpolate({ inputRange: [0, 1], outputRange: [200, -30] }) },
              ],
              shadowColor: '#9d00ff',
              width: 240,
              height: 240,
              borderRadius: 120,
              opacity: 0.15,
            }
          ]} />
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
          <View style={styles.logoContainer}>
            <Text style={[
              styles.logo, 
              { 
                color: isConnected && theme === 'feminine' ? activeColors.text : '#ffffff', 
                textShadowColor: activeColors.primary 
              }
            ]}>
              DIGITAL
            </Text>
            <Text style={[
              styles.logoSub, 
              { 
                color: activeColors.primary, 
                textShadowColor: activeColors.primary 
              }
            ]}>
              MOUSE
            </Text>
          </View>
          <View style={[
            styles.badge, 
            status === 'connected' ? styles.badgeConnected : status === 'connecting' ? styles.badgeConnecting : styles.badgeDisconnected
          ]}>
            <Text style={[styles.badgeText, { color: getBadgeTextColor() }]}>
              {status === 'connected' ? 'CONECTADO' : status === 'connecting' ? 'BUSCANDO...' : 'DESCONECTADO'}
            </Text>
          </View>
        </View>

        {/* IP CONNECTION OVERLAY PANEL (Only visible when disconnected/connecting to simplify UI) */}
        {status !== 'connected' ? (
          <View style={styles.centerPanel}>
            <View style={[styles.connectCard, { backgroundColor: activeColors.cardBg, borderColor: activeColors.borderColor }]}>
              <>
                <Text style={[styles.cardTitle, { color: activeColors.primary }]}>VINCULAR POR WI-FI</Text>
                <Text style={[styles.cardDesc, { color: activeColors.textMuted }]}>
                  Ingresa la dirección IP mostrada en tu terminal.
                </Text>
                <TextInput
                  style={[styles.ipInput, { borderColor: activeColors.borderColor, color: '#000000', backgroundColor: 'rgba(255, 255, 255, 0.85)' }]}
                  placeholder="Ej: 192.168.1.15"
                  placeholderTextColor="#000000"
                  value={ipInput}
                  onChangeText={(text) => setIpInput(text.replace(/,/g, '.'))}
                  keyboardType="numbers-and-punctuation"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </>

              <TouchableOpacity 
                onPress={handleConnect}
                disabled={status === 'connecting'}
                style={[styles.connectBtn, { backgroundColor: activeColors.primary }]}
              >
                {status === 'connecting' ? (
                  <ActivityIndicator size="small" color={primaryTextColor} />
                ) : (
                  <Text style={[styles.connectBtnText, { color: primaryTextColor }]}>CONECTAR HUD</Text>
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
          <View style={styles.mainConsoleScroll}>
            <VirtualMouse
              theme={theme}
              shape={shape}
              clutchMode={clutchMode}
              sensitivity={sensitivity}
              sendCommand={sendCommand}
              isClutchPressed={isClutchPressed}
              setIsClutchPressed={setIsClutchPressed}
              trackingMode={trackingMode}
              showKeyboard={showKeyboard}
              setShowKeyboard={setShowKeyboard}
            />
          </View>
        )}

        {/* Footer controls (Only accessible once connected to avoid clutter) */}
        {status === 'connected' && (
          <View style={styles.footer}>
            <View style={styles.row}>
              <TouchableOpacity 
                onPress={() => { setTrackingMode('gyro'); setShowKeyboard(false); }}
                style={[styles.glassBtn, styles.flexBtn, trackingMode === 'gyro' && !showKeyboard && { borderColor: activeColors.primary, borderWidth: 1 }]}
              >
                <Text style={[styles.btnLabel, { color: trackingMode === 'gyro' && !showKeyboard ? activeColors.primary : activeColors.textMuted, fontSize: 8 }]}>
                  🌐 Giro
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                onPress={() => { setTrackingMode('trackpad'); setShowKeyboard(false); }}
                style={[styles.glassBtn, styles.flexBtn, trackingMode === 'trackpad' && !showKeyboard && { borderColor: activeColors.primary, borderWidth: 1 }]}
              >
                <Text style={[styles.btnLabel, { color: trackingMode === 'trackpad' && !showKeyboard ? activeColors.primary : activeColors.textMuted, fontSize: 8 }]}>
                  💻 Trackpad
                </Text>
              </TouchableOpacity>


              <TouchableOpacity 
                onPress={() => setShowKeyboard(!showKeyboard)}
                style={[styles.glassBtn, styles.flexBtn, showKeyboard && { borderColor: activeColors.secondary, borderWidth: 1 }]}
              >
                <Text style={[styles.btnLabel, { color: showKeyboard ? activeColors.secondary : activeColors.textMuted, fontSize: 8 }]}>
                  ⌨️ Teclado
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.row}>
              <TouchableOpacity 
                onPress={() => setSettingsVisible(true)}
                style={[styles.glassBtn, styles.flexBtn]}
              >
                <Text style={[styles.btnLabel, { color: theme === 'feminine' || theme === 'retro' ? '#000000' : '#ffffff' }]}>
                  ⚙️ Personalizar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={disconnect}
                style={[styles.glassBtn, styles.flexBtn, styles.backBtn]}
              >
                <Text style={styles.backBtnText}>← Volver</Text>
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
  logoContainer: {
    alignItems: 'flex-start',
  },
  logo: {
    fontSize: 18,
    fontWeight: '900',
    fontFamily: 'System',
    letterSpacing: 4,
    color: '#ffffff',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  logoSub: {
    fontSize: 13,
    fontWeight: '300',
    fontFamily: 'System',
    letterSpacing: 8,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
    marginTop: -2,
    textTransform: 'uppercase',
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

  mainConsoleScroll: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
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
  backBtn: {
    backgroundColor: 'rgba(220, 50, 50, 0.18)',
    borderColor: 'rgba(220, 50, 50, 0.55)',
    borderWidth: 1.5,
    borderRadius: 14,
    shadowColor: '#ff3333',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ff6b6b',
    letterSpacing: 1.2,
  },
  btnLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  modeToggleContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  modeToggleBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    minWidth: 100,
    alignItems: 'center',
  },
  modeToggleText: {
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1,
  },
  glowBlob: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    opacity: 0.16,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 90,
    elevation: 20,
  },
});
