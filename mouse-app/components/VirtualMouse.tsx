import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, GestureResponderEvent, Animated, TouchableOpacity, ScrollView } from 'react-native';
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
  trackingMode: 'gyro' | 'trackpad' | 'optical';
  showKeyboard: boolean;
  setShowKeyboard: (val: boolean) => void;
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
  showKeyboard,
  setShowKeyboard,
}: VirtualMouseProps) {
  
  const [leftActive, setLeftActive] = useState(false);
  const [rightActive, setRightActive] = useState(false);
  const [scrolling, setScrolling] = useState(false);
  const [keyboardMode, setKeyboardMode] = useState<'alpha' | 'numeric' | 'symbol'>('alpha');
  const [shiftActive, setShiftActive] = useState(false);
  const [longPressOptions, setLongPressOptions] = useState<string[] | null>(null);
  const [longPressKey, setLongPressKey] = useState<string | null>(null);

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
      // Refined glass theme: softer pastel, subtle pearlescent card
      primary: '#ff82b7',
      secondary: '#e78bd6',
      card: 'rgba(255, 230, 240, 0.10)',
      border: 'rgba(231, 139, 214, 0.22)',
      textMuted: '#ffffff',
      clutchActive: 'rgba(231, 139, 214, 0.10)',
      clutchInactive: 'rgba(220,170,200,0.05)',
    },
    feminine: {
      // New feminine / fashion-forward palette: blush, gold accent, soft cream card
      primary: '#d84b7d', // Darker pink
      secondary: '#ffccd8',
      card: 'rgba(255, 230, 238, 0.35)',
      border: 'rgba(216, 75, 125, 0.35)',
      textMuted: '#2d1424', // Dark berry
      clutchActive: 'rgba(216, 75, 125, 0.15)',
      clutchInactive: 'rgba(245,230,235,0.06)',
      floralAccent: '#f9c2d6',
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
    Animated.timing(leftGlowAnim, { toValue: 1, duration: 140, useNativeDriver: true }).start();
  };

  const handleLeftRelease = () => {
    setLeftActive(false);
    sendCommand({ type: 'mouseup', button: 'left' });
    Animated.timing(leftGlowAnim, { toValue: 0, duration: 180, useNativeDriver: true }).start();
  };

  const handleRightPress = () => {
    setRightActive(true);
    triggerFeedback(Haptics.ImpactFeedbackStyle.Medium);
    sendCommand({ type: 'mousedown', button: 'right' });
    Animated.timing(rightGlowAnim, { toValue: 1, duration: 140, useNativeDriver: true }).start();
  };

  const handleRightRelease = () => {
    setRightActive(false);
    sendCommand({ type: 'mouseup', button: 'right' });
    Animated.timing(rightGlowAnim, { toValue: 0, duration: 180, useNativeDriver: true }).start();
  };

  // --- Scroll Wheel Gesture Handlers ---
  const handleScrollTouchStart = (e: any) => {
    setScrolling(true);
    lastScrollYRef.current = e.nativeEvent.touches[0].pageY;
  };

  const handleScrollTouchMove = (e: any) => {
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
        friction: 6,
        tension: 80,
        useNativeDriver: true,
      }).start();

      triggerFeedback(Haptics.ImpactFeedbackStyle.Light);
      lastScrollYRef.current = currentY;
    }
  };

  const handleScrollTouchEnd = () => {
    setScrolling(false);
    lastScrollYRef.current = null;
  };

  // --- Mouse / Pointer drag handlers for desktop (left-click grab to scroll) ---
  const getEventPageY = (e: any) => {
    // Touch events have touches, pointer/mouse events have pageY
    if (e.nativeEvent.touches && e.nativeEvent.touches[0]) return e.nativeEvent.touches[0].pageY;
    if (e.nativeEvent.pageY !== undefined) return e.nativeEvent.pageY;
    if (e.nativeEvent.locationY !== undefined) return e.nativeEvent.locationY;
    return null;
  };

  const handleScrollResponderGrant = (e: any) => {
    const y = getEventPageY(e);
    if (y !== null) {
      setScrolling(true);
      lastScrollYRef.current = y;
    }
  };

  const handleScrollResponderMove = (e: any) => {
    const y = getEventPageY(e);
    if (y === null || lastScrollYRef.current === null) return;
    const deltaY = y - lastScrollYRef.current;
    if (Math.abs(deltaY) > 8) {
      const scrollDirection = deltaY > 0 ? -1 : 1;
      sendCommand({ type: 'scroll', dy: scrollDirection * 22 });
      scrollValueRef.current += (scrollDirection * 10);
      Animated.spring(scrollOffsetAnim, {
        toValue: scrollValueRef.current % 30,
        friction: 6,
        tension: 80,
        useNativeDriver: true,
      }).start();
      triggerFeedback(Haptics.ImpactFeedbackStyle.Light);
      lastScrollYRef.current = y;
    }
  };

  const handleScrollResponderRelease = () => {
    setScrolling(false);
    lastScrollYRef.current = null;
  };

  // --- Trackball Swipe Tracking Handlers ---
  const handleTrackballTouchStart = (e: any) => {
    trackballLastXRef.current = e.nativeEvent.touches[0].pageX;
    trackballLastYRef.current = e.nativeEvent.touches[0].pageY;
  };

  const handleTrackballTouchMove = (e: any) => {
    if (trackballLastXRef.current === null || trackballLastYRef.current === null) return;
    const curX = e.nativeEvent.touches[0].pageX;
    const curY = e.nativeEvent.touches[0].pageY;

    const dx = curX - trackballLastXRef.current;
    const dy = curY - trackballLastYRef.current;

    // Interpret trackball as scroll: vertical movement maps to scroll ticks
    if (Math.abs(dy) > 6) {
      const scrollDirection = dy > 0 ? -1 : 1;
      sendCommand({ type: 'scroll', dy: scrollDirection * 22 });
      scrollValueRef.current += (scrollDirection * 10);
      Animated.spring(scrollOffsetAnim, {
        toValue: scrollValueRef.current % 30,
        friction: 6,
        tension: 80,
        useNativeDriver: true,
      }).start();
      triggerFeedback(Haptics.ImpactFeedbackStyle.Light);
      trackballLastXRef.current = curX;
      trackballLastYRef.current = curY;
    } else if (Math.abs(dx) > 10) {
      // optional horizontal scroll mapping
      const scrollDirection = dx > 0 ? 1 : -1;
      sendCommand({ type: 'scroll', dx: scrollDirection * 22 });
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
  const handleTouchpadStart = (e: any) => {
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

  const handleTouchpadMove = (e: any) => {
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

  const handleKeyPress = (key: string) => {
    triggerFeedback(Haptics.ImpactFeedbackStyle.Light);
    sendCommand({ type: 'key', key });
  };

  const getAlternatives = (ch: string) => {
    const map: Record<string, string[]> = {
      a: ['á','à','ä','â','ã','å'],
      e: ['é','è','ë','ê'],
      i: ['í','ì','ï','î'],
      o: ['ó','ò','ö','ô','õ'],
      u: ['ú','ù','ü','û'],
      n: ['ñ'],
      c: ['ç'],
    };
    return map[ch.toLowerCase()] || [];
  };

  const handleKeyLongPress = (ch: string) => {
    const alts = getAlternatives(ch);
    if (alts.length) {
      setLongPressOptions(alts);
      setLongPressKey(ch);
    } else {
      // Fallback: open symbols keyboard
      setKeyboardMode('symbol');
    }
  };

  const handleSelectLongOption = (opt: string) => {
    handleKeyPress(opt);
    setLongPressOptions(null);
    setLongPressKey(null);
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

  const primaryTextColor = theme === 'retro' || theme === 'glass' ? '#ffffff' : '#000000';

  // Make primary text white for glass/retro, but dark berry for feminine for contrast on pastel backgrounds
  const primaryTextColorAdjusted = theme === 'retro' || theme === 'glass' ? '#ffffff' : (theme === 'feminine' ? '#2d1424' : '#000000');

  const getSpecialKeyTextStyle = () => {
    const isLightTheme = theme === 'feminine' || theme === 'retro';
    return {
      color: isLightTheme ? '#2d1424' : '#ffffff',
      fontWeight: 'bold' as const,
    };
  };

  const getKeyStyle = () => {
    switch (theme) {
      case 'cyberpunk':
        return {
          backgroundColor: 'rgba(5, 6, 15, 0.9)',
          borderColor: 'rgba(0, 255, 255, 0.3)',
          borderWidth: 1.5,
          borderRadius: 8,
          shadowColor: '#00ffff',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.2,
          shadowRadius: 3,
        };
      case 'glass':
        return {
          backgroundColor: 'rgba(255, 230, 240, 0.06)',
          borderColor: 'rgba(231, 139, 214, 0.18)',
          borderWidth: 1,
          borderRadius: 12,
        };
      case 'feminine':
        return {
          backgroundColor: 'rgba(255, 110, 158, 0.08)',
          borderColor: 'rgba(255, 110, 158, 0.25)',
          borderWidth: 1,
          borderRadius: 14,
          shadowColor: activeColors.primary,
          shadowOpacity: 0.05,
        };
      case 'mono':
        return {
          backgroundColor: '#1c1c1c',
          borderColor: 'rgba(255, 255, 255, 0.1)',
          borderWidth: 1,
          borderRadius: 4,
        };
      case 'retro':
      default:
        return {
          backgroundColor: '#dfdfdf',
          borderRadius: 4,
          borderWidth: 2,
          borderLeftColor: '#ffffff',
          borderTopColor: '#ffffff',
          borderRightColor: '#808080',
          borderBottomColor: '#808080',
        };
    }
  };

  const getKeyTextStyle = () => {
    switch (theme) {
      case 'cyberpunk':
        return {
          color: '#00ffff',
          textShadowColor: 'rgba(0, 255, 255, 0.5)',
          textShadowOffset: { width: 0, height: 0 },
          textShadowRadius: 4,
          fontFamily: 'System',
          fontWeight: 'bold' as const,
        };
      case 'glass':
        return {
          color: '#ffffff',
          fontFamily: 'System',
          fontWeight: '600' as const,
        };
      case 'feminine':
        return {
          color: '#2d1424',
          fontFamily: 'System',
          fontWeight: '700' as const,
        };
      case 'mono':
        return {
          color: '#ffffff',
          fontFamily: 'System',
          fontWeight: '500' as const,
        };
      case 'retro':
      default:
        return {
          color: '#000000',
          fontFamily: 'System',
          fontWeight: 'bold' as const,
        };
    }
  };

  return (
    <View style={styles.mainWrapper}>
      {/* Mouse shell - hidden when keyboard is active */}
      {!showKeyboard && (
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
        {(theme === 'glass' || theme === 'feminine') && (
          <>
            {/* Left Cat Ear */}
            <View
              style={[
                styles.catEar,
                (theme === 'feminine') ? {
                  left: 15,
                  backgroundColor: activeColors.floralAccent || '#ffd6e8',
                  borderLeftColor: activeColors.primary,
                } : {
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
                (theme === 'feminine') ? {
                  right: 15,
                  backgroundColor: activeColors.primary,
                  borderRightColor: activeColors.floralAccent || '#ffd6e8',
                } : {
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
            onStartShouldSetResponder={() => true}
            onResponderGrant={handleScrollResponderGrant}
            onResponderMove={handleScrollResponderMove}
            onResponderRelease={handleScrollResponderRelease}
            style={[
              styles.scrollContainer, 
              { 
                borderColor: scrolling ? activeColors.secondary : activeColors.border,
                shadowColor: scrolling ? activeColors.secondary : activeColors.primary,
              }
            ]}
          >
            {shape === 'curve' ? (
              <View style={styles.curveScrollContainer}>
                <Animated.View
                  style={[
                    styles.curveIndicator,
                    {
                      transform: [
                        {
                          translateY: scrollOffsetAnim.interpolate({ inputRange: [-30, 30], outputRange: [-40, 40] }),
                        },
                      ],
                    },
                  ]}
                />
              </View>
            ) : (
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
            )}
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
             <Text style={[styles.clutchLabel, { color: isClutchPressed || trackingMode === 'trackpad' ? (theme === 'feminine' ? '#2d1424' : '#ffffff') : activeColors.textMuted }]}>
              {trackingMode === 'trackpad' ? 'Trackpad: Desliza para mover' : isClutchPressed ? 'Mover Activado' : 'Mantén para mover'}
            </Text>
          </View>
        </View>

      </View>
      )}

      {/* Alphanumeric keyboard rendered below the mouse when toggled */}
      {showKeyboard && (
        <View style={[
          styles.keyboardContainer, 
          { 
            borderColor: activeColors.border, 
            backgroundColor: activeColors.card,
            shadowColor: activeColors.primary,
          }
        ]}> 
          
          {/* Keyboard Header Tabs */}
          <View style={[styles.keyboardHeaderTabs, { borderBottomColor: activeColors.border }]}>
            <View style={styles.keyboardTabsLeft}>
              <TouchableOpacity
                style={[styles.keyboardTab, keyboardMode === 'alpha' && styles.keyboardTabActive, keyboardMode === 'alpha' && { borderColor: activeColors.primary }]}
                onPress={() => setKeyboardMode('alpha')}
              >
                <Text style={[styles.keyboardTabLabel, keyboardMode === 'alpha' && { color: activeColors.primary }]}>ABC</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.keyboardTab, keyboardMode === 'numeric' && styles.keyboardTabActive, keyboardMode === 'numeric' && { borderColor: activeColors.primary }]}
                onPress={() => setKeyboardMode('numeric')}
              >
                <Text style={[styles.keyboardTabLabel, keyboardMode === 'numeric' && { color: activeColors.primary }]}>123</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.keyboardTab, keyboardMode === 'symbol' && styles.keyboardTabActive, keyboardMode === 'symbol' && { borderColor: activeColors.primary }]}
                onPress={() => setKeyboardMode('symbol')}
              >
                <Text style={[styles.keyboardTabLabel, keyboardMode === 'symbol' && { color: activeColors.primary }]}>#+=</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.keyboardCloseBtn}
              onPress={() => {
                triggerFeedback(Haptics.ImpactFeedbackStyle.Medium);
                setShowKeyboard(false);
              }}
            >
              <Text style={styles.keyboardCloseBtnLabel}>✖</Text>
            </TouchableOpacity>
          </View>

          {/* Emoji row */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            contentContainerStyle={styles.emojiRowScroll}
            style={styles.emojiScrollView}
          >
            {['😀','😂','😍','👍','🙏','🔥','🎉','🤔','😴','😎','💩','❤️','✨','👏','🚀','💡','📱','💻','🎮'].map((em) => (
              <TouchableOpacity key={em} style={styles.emojiButton} onPress={() => handleKeyPress(em)}>
                <Text style={styles.emojiLabel}>{em}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.keyboardInner}>
            {keyboardMode === 'numeric' && (
              <>
                {['123','456','789','0.-'].map((r, i) => (
                  <View key={i} style={styles.keyRow}>
                    {r.split("").map((k,chIdx) => {
                      if (k === '-') return (
                        <TouchableOpacity 
                          key={chIdx} 
                          style={[styles.keyButton, styles.keyButtonFlex, getKeyStyle()]} 
                          onPress={() => handleKeyPress('.')}
                        >
                          <Text style={[styles.keyLabel, getKeyTextStyle()]}>.</Text>
                        </TouchableOpacity>
                      );
                      return (
                        <TouchableOpacity 
                          key={chIdx} 
                          style={[styles.keyButton, styles.keyButtonFlex, getKeyStyle()]} 
                          onPress={() => handleKeyPress(k)}
                        >
                          <Text style={[styles.keyLabel, getKeyTextStyle()]}>{k}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
                <View style={[styles.keyRow, styles.keyRowBottom]}>
                  <TouchableOpacity style={[styles.keyButton, styles.spaceKey, getKeyStyle()]} onPress={() => handleKeyPress(' ')}>
                    <Text style={[styles.keyLabel, getKeyTextStyle()]}>SPACE</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.keyButton, styles.backKey]} onPress={() => handleKeyPress('BACKSPACE')}>
                    <Text style={[styles.keyLabel, getSpecialKeyTextStyle()]}>DEL</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {keyboardMode === 'alpha' && (
              <>
                {['qwertyuiop','asdfghjkl','zxcvbnm'].map((row, idx) => (
                  <View key={idx} style={styles.keyRow}>
                    {row.split("").map((ch) => {
                      const label = shiftActive ? ch.toUpperCase() : ch;
                      return (
                        <TouchableOpacity
                          key={ch}
                          style={[styles.keyButton, styles.keyButtonFlex, getKeyStyle()]}
                          onPress={() => handleKeyPress(label)}
                          onLongPress={() => handleKeyLongPress(ch)}
                          delayLongPress={300}
                        >
                          <Text style={[styles.keyLabel, getKeyTextStyle()]}>{label}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
                <View style={[styles.keyRow, styles.keyRowBottom]}>
                  <TouchableOpacity 
                    style={[styles.keyButton, styles.shiftKey, shiftActive && { backgroundColor: activeColors.primary }]} 
                    onPress={() => setShiftActive(!shiftActive)}
                  >
                    <Text style={[styles.keyLabel, { color: shiftActive ? primaryTextColor : activeColors.textMuted }]}>{shiftActive ? '⇧' : '⇪'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.keyButton, styles.spaceKey, getKeyStyle()]} onPress={() => handleKeyPress(' ')}>
                    <Text style={[styles.keyLabel, getKeyTextStyle()]}>SPACE</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.keyButton, styles.enterKey]} onPress={() => handleKeyPress('ENTER')}>
                    <Text style={[styles.keyLabel, getSpecialKeyTextStyle()]}>RETURN</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.keyButton, styles.backKey]} onPress={() => handleKeyPress('BACKSPACE')}>
                    <Text style={[styles.keyLabel, getSpecialKeyTextStyle()]}>DEL</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {keyboardMode === 'symbol' && (
              <>
                {['!@#$%','^&*()_','-+=[]{}',';:\'\"<>/?'].map((row, idx) => (
                  <View key={idx} style={styles.keyRow}>
                    {row.split("").map((sym) => (
                      <TouchableOpacity key={sym} style={[styles.keyButton, styles.keyButtonFlex, getKeyStyle()]} onPress={() => handleKeyPress(sym)}>
                        <Text style={[styles.keyLabel, getKeyTextStyle()]}>{sym}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ))}
                <View style={[styles.keyRow, styles.keyRowBottom]}>
                  <TouchableOpacity style={[styles.keyButton, styles.spaceKey, getKeyStyle()]} onPress={() => handleKeyPress(' ')}>
                    <Text style={[styles.keyLabel, getKeyTextStyle()]}>SPACE</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.keyButton, styles.backKey]} onPress={() => handleKeyPress('BACKSPACE')}>
                    <Text style={[styles.keyLabel, getSpecialKeyTextStyle()]}>DEL</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

          </View>
        </View>
      )}

      {/* Long-press popup */}
      {longPressOptions && (
        <View style={styles.longPressPopup} pointerEvents="box-none">
          <View style={[styles.longPressInner, { backgroundColor: activeColors.card, borderColor: activeColors.border }]}> 
            {longPressOptions.map((opt) => (
              <TouchableOpacity key={opt} style={styles.longPressOption} onPress={() => handleSelectLongOption(opt)}>
                <Text style={[styles.keyLabel, { color: activeColors.textMuted }]}>{opt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  mouseShell: {
    width: '100%',
    height: 440,
    maxWidth: 320,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  buttonsRow: {
    height: '20%',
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
    top: '22%',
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
  curveScrollContainer: {
    width: 24,
    height: 120,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  curveIndicator: {
    width: 14,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.12)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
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
    height: '78%',
    paddingHorizontal: 10,
    paddingVertical: 8,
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
    fontSize: 22,
    marginBottom: 4,
  },
  clutchLabel: {
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1,
    textTransform: uppercaseLabelStyle(),
  },
  keyboardContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 320,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 6,
  },
  keyboardHeaderTabs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingBottom: 6,
    marginBottom: 6,
  },
  keyboardTabsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  keyboardTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  keyboardTabActive: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
  },
  keyboardTabLabel: {
    color: '#aaa',
    fontWeight: '700',
    fontSize: 12,
  },
  keyboardCloseBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  keyboardCloseBtnLabel: {
    color: '#ff4444',
    fontWeight: '700',
    fontSize: 14,
  },
  mainWrapper: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyboardInner: {
    alignItems: 'center',
  },
  keyRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 4,
  },
  keyButton: {
    minWidth: 20,
    height: 40,
    marginHorizontal: 2,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 2,
  },
  keyButtonFlex: {
    flex: 1,
    flexBasis: 0,
    minWidth: 18,
    maxWidth: 42,
  },
  keyLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  keyRowBottom: {
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  spaceKey: {
    flex: 1.8,
    marginHorizontal: 2,
    minWidth: 100,
    backgroundColor: 'rgba(255,255,255,0.04)'
  },
  backKey: {
    minWidth: 46,
    backgroundColor: 'rgba(255,0,0,0.06)'
  },
  shiftKey: {
    minWidth: 40,
    backgroundColor: 'rgba(255,255,255,0.03)'
  },
  enterKey: {
    minWidth: 54,
    backgroundColor: 'rgba(0,150,255,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    marginHorizontal: 2,
  },
  emojiScrollView: {
    width: '100%',
    maxHeight: 46,
  },
  emojiRowScroll: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
  },
  emojiButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    backgroundColor: 'rgba(255,255,255,0.02)'
  },
  emojiLabel: {
    fontSize: 18,
  },
  longPressPopup: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 180,
    alignItems: 'center',
    zIndex: 60,
  },
  longPressInner: {
    flexDirection: 'row',
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  longPressOption: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginHorizontal: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.02)',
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
