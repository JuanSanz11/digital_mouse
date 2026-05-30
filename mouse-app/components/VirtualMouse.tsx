import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, TouchEvent, Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ThemeType, ShapeType, ClutchType } from './Customizer';

interface VirtualMouseProps {
  theme: ThemeType;
  shape: ShapeType;
  clutchMode: ClutchType;
  sensitivity: number;
  sendCommand: (cmd: any) => void;
  isClutchPressed: boolean;
  setIsClutchPressed: (val: boolean) => void;
  trackingMode: 'gyro' | 'trackpad';
}

export function VirtualMouse({
  theme,
  shape,
  clutchMode,
  sensitivity,
  sendCommand,
  isClutchPressed,
  setIsClutchPressed,
  trackingMode,
}: VirtualMouseProps) {
  
  const [leftActive, setLeftActive] = useState(false);
  const [rightActive, setRightActive] = useState(false);
  const [scrolling, setScrolling] = useState(false);

  // Animation values for visual interactions
  const scrollOffsetAnim = useRef(new Animated.Value(0)).current;
  const leftGlowAnim = useRef(new Animated.Value(0)).current;
  const rightGlowAnim = useRef(new Animated.Value(0)).current;

  // Track scroll gesture positions
  const lastScrollYRef = useRef<number | null>(null);
  const scrollValueRef = useRef(0);

  // Trackball swipe tracking
  const trackballLastXRef = useRef<number | null>(null);
  const trackballLastYRef = useRef<number | null>(null);

  // Trackpad swipe tracking
  const lastTouchXRef = useRef<number | null>(null);
  const lastTouchYRef = useRef<number | null>(null);

  // Dynamic Theme Styling
  const colors = {
    cyberpunk: {
      primary: '#00ffff',
      secondary: '#ff0066',
      card: 'rgba(5, 6, 15, 0.85)',
      border: 'rgba(0, 255, 255, 0.35)',
      textMuted: '#a8b0d8',
      clutchActive: 'rgba(0, 255, 255, 0.12)',
      clutchInactive: 'rgba(0,0,0,0.2)',
    },
    glass: {
      primary: '#ff69b4',
      secondary: '#d946ef',
      card: 'rgba(255, 182, 193, 0.08)',
      border: 'rgba(255, 105, 180, 0.25)',
      textMuted: '#ffffff',
      clutchActive: 'rgba(255, 105, 180, 0.12)',
      clutchInactive: 'rgba(200,100,200,0.05)',
    },
    mono: {
      primary: '#ffffff',
      secondary: '#888888',
      card: '#141414',
      border: 'rgba(255, 255, 255, 0.15)',
      textMuted: '#aaaaaa',
      clutchActive: 'rgba(255, 255, 255, 0.1)',
      clutchInactive: 'rgba(0,0,0,0.4)',
    },
    retro: {
      primary: '#000080',
      secondary: '#800080',
      card: '#dfdfdf',
      border: '#dfdfdf',
      textMuted: '#1a1a1a',
      clutchActive: 'rgba(0, 0, 128, 0.15)',
      clutchInactive: 'rgba(0, 0, 0, 0.08)',
      lightEdge: '#ffffff',
      darkEdge: '#808080',
    }
  };

  const activeColors = colors[theme];

  const triggerFeedback = (style: Haptics.ImpactFeedbackStyle) => {
    try {
      Haptics.impactAsync(style);
    } catch (e) {
      // Safe to ignore in simulation
    }
  };

  // --- Click Area Triggers ---
  const handleLeftPress = () => {
    setLeftActive(true);
    triggerFeedback(Haptics.ImpactFeedbackStyle.Medium);
    sendCommand({ type: 'mousedown', button: 'left' });
    Animated.timing(leftGlowAnim, { toValue: 1, duration: 100, useNativeDriver: false }).start();
  };

  const handleLeftRelease = () => {
    setLeftActive(false);
    sendCommand({ type: 'mouseup', button: 'left' });
    Animated.timing(leftGlowAnim, { toValue: 0, duration: 150, useNativeDriver: false }).start();
  };

  const handleRightPress = () => {
    setRightActive(true);
    triggerFeedback(Haptics.ImpactFeedbackStyle.Medium);
    sendCommand({ type: 'mousedown', button: 'right' });
    Animated.timing(rightGlowAnim, { toValue: 1, duration: 100, useNativeDriver: false }).start();
  };

  const handleRightRelease = () => {
    setRightActive(false);
    sendCommand({ type: 'mouseup', button: 'right' });
    Animated.timing(rightGlowAnim, { toValue: 0, duration: 150, useNativeDriver: false }).start();
  };

  // --- Scroll Wheel Gesture Handlers ---
  const handleScrollTouchStart = (e: TouchEvent) => {
    setScrolling(true);
    lastScrollYRef.current = e.nativeEvent.touches[0].pageY;
  };

  const handleScrollTouchMove = (e: TouchEvent) => {
    if (lastScrollYRef.current === null) return;
    const currentY = e.nativeEvent.touches[0].pageY;
    const deltaY = currentY - lastScrollYRef.current;

    // Movement threshold to simulate detents/ticks
    if (Math.abs(deltaY) > 8) {
      const scrollDirection = deltaY > 0 ? -1 : 1;
      sendCommand({ type: 'scroll', dy: scrollDirection * 22 });
      
      // Visual feedback rotation Snappy snap spring
      scrollValueRef.current += (scrollDirection * 10);
      Animated.spring(scrollOffsetAnim, {
        toValue: scrollValueRef.current % 30,
        friction: 5,  // Low friction allows a smooth organic swing
        tension: 50,  // Mechanical snappy snap
        useNativeDriver: false,
      }).start();

      triggerFeedback(Haptics.ImpactFeedbackStyle.Light);
      lastScrollYRef.current = currentY;
    }
  };

  const handleScrollTouchEnd = () => {
    setScrolling(false);
    lastScrollYRef.current = null;
  };

  // --- Trackball Swipe Tracking Handlers ---
  const handleTrackballTouchStart = (e: TouchEvent) => {
    trackballLastXRef.current = e.nativeEvent.touches[0].pageX;
    trackballLastYRef.current = e.nativeEvent.touches[0].pageY;
  };

  const handleTrackballTouchMove = (e: TouchEvent) => {
    if (trackballLastXRef.current === null || trackballLastYRef.current === null) return;
    const curX = e.nativeEvent.touches[0].pageX;
    const curY = e.nativeEvent.touches[0].pageY;

    const dx = curX - trackballLastXRef.current;
    const dy = curY - trackballLastYRef.current;

    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      // Send continuous relative move coordinates
      sendCommand({
        type: 'move',
        dx: dx * sensitivity * 1.5,
        dy: dy * sensitivity * 1.5
      });

      triggerFeedback(Haptics.ImpactFeedbackStyle.Light);
      
      trackballLastXRef.current = curX;
      trackballLastYRef.current = curY;
    }
  };

  const handleTrackballTouchEnd = () => {
    trackballLastXRef.current = null;
    trackballLastYRef.current = null;
  };

  // --- Touchpad (Clutch or Trackpad Mode) Handlers ---
  const handleTouchpadStart = (e: TouchEvent) => {
    if (trackingMode === 'trackpad') {
      lastTouchXRef.current = e.nativeEvent.touches[0].pageX;
      lastTouchYRef.current = e.nativeEvent.touches[0].pageY;
      triggerFeedback(Haptics.ImpactFeedbackStyle.Light);
    } else {
      if (clutchMode === 'hold') {
        setIsClutchPressed(true);
      } else {
        setIsClutchPressed(!isClutchPressed);
      }
      triggerFeedback(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  const handleTouchpadMove = (e: TouchEvent) => {
    if (trackingMode === 'trackpad') {
      if (lastTouchXRef.current === null || lastTouchYRef.current === null) return;
      const curX = e.nativeEvent.touches[0].pageX;
      const curY = e.nativeEvent.touches[0].pageY;

      const dx = curX - lastTouchXRef.current;
      const dy = curY - lastTouchYRef.current;

      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        // Send relative swipe vectors
        sendCommand({
          type: 'move',
          dx: dx * sensitivity * 1.8,
          dy: dy * sensitivity * 1.8
        });

        lastTouchXRef.current = curX;
        lastTouchYRef.current = curY;
      }
    }
  };

  const handleTouchpadEnd = () => {
    if (trackingMode === 'trackpad') {
      lastTouchXRef.current = null;
      lastTouchYRef.current = null;
    } else {
      if (clutchMode === 'hold') {
        setIsClutchPressed(false);
      }
    }
  };

  // Border radius dynamic adjustments based on shape settings
  const getShellStyle = () => {
    if (theme === 'retro') {
      return {
        borderRadius: 8,
        borderWidth: 3,
      };
    }
    if (shape === 'angular') {
      return {
        borderRadius: 12,
        borderWidth: 2,
      };
    }
    return {
      borderRadius: 40,
      borderWidth: 1,
    };
  };

  // Retro styling for buttons (squared in retro mode)
  const getRetroButtonStyle = (isLeft: boolean) => {
    if (theme === 'retro') {
      return {
        borderRadius: 4,
        borderWidth: 2,
        borderLeftColor: 'white',
        borderTopColor: 'white',
        borderRightColor: '#808080',
        borderBottomColor: '#808080',
      };
    }
    return {};
  };

  return (
    <View style={[
      styles.mouseShell, 
      getShellStyle(),
      { 
        backgroundColor: activeColors.card, 
        borderColor: activeColors.border,
        shadowColor: activeColors.primary,
      }
    ]}>
      
      {/* Cat Ears - Only in Glass theme */}
      {theme === 'glass' && (
        <>
          {/* Left Cat Ear */}
          <View
            style={[
              styles.catEar,
              {
                left: 15,
                backgroundColor: '#ff69b4',
                borderLeftColor: '#d946ef',
              },
            ]}
          />
          {/* Right Cat Ear */}
          <View
            style={[
              styles.catEar,
              {
                right: 15,
                backgroundColor: '#ff69b4',
                borderRightColor: '#d946ef',
              },
            ]}
          />
        </>
      )}
      
      {/* Click Buttons Row */}
      <View style={[styles.buttonsRow, { borderBottomColor: activeColors.border }]}>
        
        {/* Left Button - Cat Eye in Glass theme */}
        <View 
          onTouchStart={handleLeftPress}
          onTouchEnd={handleLeftRelease}
          style={[
            styles.btn, 
            styles.btnLeft, 
            { borderRightColor: activeColors.border },
            leftActive && { backgroundColor: theme === 'retro' ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.03)' },
            getRetroButtonStyle(true),
            theme === 'glass' && styles.catEyeButton
          ]}
        >
          <Animated.View style={[
            styles.btnGlow, 
            { 
              backgroundColor: activeColors.primary,
              opacity: leftGlowAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.15] })
            }
          ]} />
          {theme === 'glass' ? (
            <View style={[styles.catPupil, { backgroundColor: activeColors.primary }]} />
          ) : (
            <Text style={[styles.btnLabel, { color: activeColors.textMuted }]}>IZQ</Text>
          )}
        </View>

        {/* Right Button - Cat Eye in Glass theme */}
        <View 
          onTouchStart={handleRightPress}
          onTouchEnd={handleRightRelease}
          style={[
            styles.btn, 
            styles.btnRight,
            rightActive && { backgroundColor: theme === 'retro' ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.03)' },
            getRetroButtonStyle(false),
            theme === 'glass' && styles.catEyeButton
          ]}
        >
          <Animated.View style={[
            styles.btnGlow, 
            { 
              backgroundColor: activeColors.secondary,
              opacity: rightGlowAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.15] })
            }
          ]} />
          {theme === 'glass' ? (
            <View style={[styles.catPupil, { backgroundColor: activeColors.secondary }]} />
          ) : (
            <Text style={[styles.btnLabel, { color: activeColors.textMuted }]}>DER</Text>
          )}
        </View>

      </View>

      {/* Central Scroll Wheel (Hidden in trackball mode) */}
      {shape !== 'trackball' && (
        <View 
          onTouchStart={handleScrollTouchStart}
          onTouchMove={handleScrollTouchMove}
          onTouchEnd={handleScrollTouchEnd}
          style={[
            styles.scrollContainer, 
            { 
              borderColor: scrolling ? activeColors.secondary : activeColors.border,
              shadowColor: scrolling ? activeColors.secondary : activeColors.primary,
            }
          ]}
        >
          <View style={styles.scrollWheel}>
            {[0, 1, 2, 3, 4].map((i) => {
              const yTranslate = scrollOffsetAnim.interpolate({
                inputRange: [-30, 30],
                outputRange: [-25 + i * 22, 15 + i * 22],
              });

              // Breathtaking 3D cylindrical perspective scaling and fading
              const baseOpacity = i === 2 ? 0.95 : (i === 1 || i === 3) ? 0.65 : 0.15;
              const baseScaleY = i === 2 ? 1.0 : (i === 1 || i === 3) ? 0.75 : 0.35;

              return (
                <Animated.View 
                  key={i} 
                  style={[
                    styles.wheelRib, 
                    { 
                      backgroundColor: scrolling ? activeColors.secondary : activeColors.primary,
                      transform: [
                        { translateY: yTranslate },
                        { scaleY: baseScaleY }
                      ],
                      opacity: scrolling ? baseOpacity * 0.9 : baseOpacity * 0.4
                    }
                  ]} 
                />
              );
            })}
          </View>
        </View>
      )}

      {/* Retro Trackball Component (Visible in trackball mode) */}
      {shape === 'trackball' && (
        <View 
          onTouchStart={handleTrackballTouchStart}
          onTouchMove={handleTrackballTouchMove}
          onTouchEnd={handleTrackballTouchEnd}
          style={[styles.trackballContainer, { borderColor: activeColors.border, shadowColor: activeColors.primary }]}
        >
          <View style={[styles.trackball, { backgroundColor: activeColors.primary }]}>
            <View style={styles.trackballGloss} />
          </View>
        </View>
      )}

      {/* Bottom Touchpad / Clutch Area */}
      <View style={styles.touchpadArea}>
        <View 
          onTouchStart={handleTouchpadStart}
          onTouchMove={handleTouchpadMove}
          onTouchEnd={handleTouchpadEnd}
          style={[
            styles.clutchBtn, 
            { 
              borderColor: isClutchPressed || trackingMode === 'trackpad' ? activeColors.primary : 'rgba(255,255,255,0.05)',
              backgroundColor: isClutchPressed || trackingMode === 'trackpad' ? activeColors.clutchActive : activeColors.clutchInactive 
            }
          ]}
        >
          <Text style={[styles.clutchIcon, { color: isClutchPressed || trackingMode === 'trackpad' ? activeColors.primary : activeColors.textMuted }]}>
            {trackingMode === 'trackpad' ? '💻' : isClutchPressed ? '🖐️' : '✊'}
          </Text>
          <Text style={[styles.clutchLabel, { color: isClutchPressed || trackingMode === 'trackpad' ? '#ffffff' : activeColors.textMuted }]}>
            {trackingMode === 'trackpad' ? 'Trackpad: Desliza para mover' : isClutchPressed ? 'Mover Activado' : 'Mantén para mover'}
          </Text>
        </View>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  mouseShell: {
    width: '100%',
    height: '100%',
    maxWidth: 320,
    maxHeight: 480,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  buttonsRow: {
    height: '30%',
    flexDirection: 'row',
    borderBottomWidth: 1,
    position: 'relative',
  },
  btn: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  btnLeft: {
    borderRightWidth: 1,
  },
  btnRight: {},
  btnGlow: {
    position: 'absolute',
    width: '150%',
    height: '150%',
    borderRadius: 150,
  },
  btnLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'System',
    letterSpacing: 2,
    marginTop: 10,
  },
  scrollContainer: {
    position: 'absolute',
    top: '30%',
    left: '50%',
    transform: [{ translateX: -38 }, { translateY: -75 }],
    width: 76,
    height: 150,
    borderRadius: 38,
    backgroundColor: '#020308',
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },
  scrollWheel: {
    width: 44,
    height: 114,
    borderRadius: 22,
    backgroundColor: '#101428',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.03)',
    position: 'relative',
    overflow: 'hidden',
  },
  wheelRib: {
    position: 'absolute',
    left: 9,
    width: 24,
    height: 3,
    borderRadius: 2,
  },
  trackballContainer: {
    position: 'absolute',
    top: '30%',
    left: '50%',
    transform: [{ translateX: -50 }, { translateY: -50 }],
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#020308',
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 15,
    elevation: 5,
  },
  trackball: {
    width: 80,
    height: 80,
    borderRadius: 40,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.5,
    shadowRadius: 5,
    position: 'relative',
    overflow: 'hidden',
  },
  trackballGloss: {
    position: 'absolute',
    top: 5,
    left: 5,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  touchpadArea: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clutchBtn: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  clutchIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  clutchLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    textTransform: uppercaseLabelStyle(),
  },
  retroShell: {
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 8,
    borderLeftColor: '#ffffff',
    borderTopColor: '#ffffff',
    borderRightColor: '#808080',
    borderBottomColor: '#808080',
  },
  catEar: {
    position: 'absolute',
    top: -12,
    width: 20,
    height: 28,
    backgroundColor: '#ff69b4',
    borderRadius: 50,
    zIndex: 20,
    borderWidth: 2,
    borderLeftColor: '#d946ef',
    borderTopColor: '#d946ef',
  },
  catEyeButton: {
    borderRadius: 20,
    backgroundColor: 'rgba(255, 182, 193, 0.15)',
  },
  catPupil: {
    width: 12,
    height: 16,
    borderRadius: 6,
    opacity: 0.8,
  },
});

function uppercaseLabelStyle(): 'none' | 'capitalize' | 'uppercase' | 'lowercase' | undefined {
  return 'uppercase';
}
