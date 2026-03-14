import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";

const C = Colors.dark;

interface CaptionSegment {
  id: string;
  text: string;
  timestamp: number;
  isFinal: boolean;
}

function PulseRing({ active }: { active: boolean }) {
  const scale1 = useSharedValue(1);
  const opacity1 = useSharedValue(0);
  const scale2 = useSharedValue(1);
  const opacity2 = useSharedValue(0);

  useEffect(() => {
    if (active) {
      scale1.value = withRepeat(
        withSequence(
          withTiming(1.8, { duration: 1200 }),
          withTiming(1, { duration: 0 })
        ),
        -1
      );
      opacity1.value = withRepeat(
        withSequence(
          withTiming(0.6, { duration: 200 }),
          withTiming(0, { duration: 1000 })
        ),
        -1
      );
      scale2.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 600 }),
          withTiming(2.2, { duration: 1200 }),
          withTiming(1, { duration: 0 })
        ),
        -1
      );
      opacity2.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 600 }),
          withTiming(0.3, { duration: 200 }),
          withTiming(0, { duration: 1000 })
        ),
        -1
      );
    } else {
      scale1.value = withTiming(1, { duration: 300 });
      opacity1.value = withTiming(0, { duration: 300 });
      scale2.value = withTiming(1, { duration: 300 });
      opacity2.value = withTiming(0, { duration: 300 });
    }
  }, [active]);

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: scale1.value }],
    opacity: opacity1.value,
  }));
  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: scale2.value }],
    opacity: opacity2.value,
  }));

  return (
    <>
      <Animated.View style={[styles.pulseRing, ring2Style]} />
      <Animated.View style={[styles.pulseRing, ring1Style]} />
    </>
  );
}

function WaveBar({ index, active }: { index: number; active: boolean }) {
  const height = useSharedValue(4);

  useEffect(() => {
    if (active) {
      const delay = index * 80;
      const minH = 4 + Math.random() * 6;
      const maxH = 18 + Math.random() * 16;
      setTimeout(() => {
        height.value = withRepeat(
          withSequence(
            withTiming(maxH, { duration: 300 + Math.random() * 200 }),
            withTiming(minH, { duration: 300 + Math.random() * 200 })
          ),
          -1,
          true
        );
      }, delay);
    } else {
      height.value = withTiming(4, { duration: 400 });
    }
  }, [active]);

  const barStyle = useAnimatedStyle(() => ({
    height: height.value,
  }));

  return <Animated.View style={[styles.waveBar, barStyle]} />;
}

function Waveform({ active }: { active: boolean }) {
  return (
    <View style={styles.waveformRow}>
      {Array.from({ length: 9 }).map((_, i) => (
        <WaveBar key={i} index={i} active={active} />
      ))}
    </View>
  );
}

function TimerDisplay({ seconds }: { seconds: number }) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <Text style={styles.timerText}>
      {h > 0 ? `${pad(h)}:` : ""}
      {pad(m)}:{pad(s)}
    </Text>
  );
}

function CaptionBubble({
  segment,
  isLast,
}: {
  segment: CaptionSegment;
  isLast: boolean;
}) {
  return (
    <Animated.View
      entering={FadeInDown.duration(300).springify()}
      style={[
        styles.captionBubble,
        isLast && !segment.isFinal && styles.captionBubbleActive,
      ]}
    >
      <Text
        style={[
          styles.captionText,
          !segment.isFinal && styles.captionTextInterim,
        ]}
      >
        {segment.text}
      </Text>
      <Text style={styles.captionTime}>
        {new Date(segment.timestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </Text>
    </Animated.View>
  );
}

function ControlButton({
  icon,
  label,
  onPress,
  active,
  danger,
  large,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  active?: boolean;
  danger?: boolean;
  large?: boolean;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.92, { damping: 20, stiffness: 300 });
  };
  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 20, stiffness: 300 });
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Animated.View style={[styles.controlWrap, animStyle]}>
        <View
          style={[
            styles.controlBtn,
            large && styles.controlBtnLarge,
            active && styles.controlBtnActive,
            danger && styles.controlBtnDanger,
          ]}
        >
          {icon}
        </View>
        <Text style={styles.controlLabel}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export default function CaptionCallScreen() {
  const insets = useSafeAreaInsets();
  const [callActive, setCallActive] = useState(false);
  const [listening, setListening] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(false);
  const [timer, setTimer] = useState(0);
  const [captions, setCaptions] = useState<CaptionSegment[]>([]);
  const [interimText, setInterimText] = useState("");
  const flatListRef = useRef<FlatList>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognitionRef = useRef<any>(null);

  const captionsWithInterim = React.useMemo(() => {
    if (!interimText) return captions;
    return [
      ...captions,
      {
        id: "interim",
        text: interimText,
        timestamp: Date.now(),
        isFinal: false,
      } as CaptionSegment,
    ];
  }, [captions, interimText]);

  const addCaption = useCallback((text: string, isFinal: boolean) => {
    if (!text.trim()) return;
    if (isFinal) {
      setInterimText("");
      setCaptions((prev) => [
        ...prev,
        {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
          text: text.trim(),
          timestamp: Date.now(),
          isFinal: true,
        },
      ]);
    } else {
      setInterimText(text);
    }
  }, []);

  const startWebSpeech = useCallback(() => {
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) return false;

    const recognition = new SR();
    recognitionRef.current = recognition;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      let interim = "";
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += t;
        } else {
          interim += t;
        }
      }
      if (final) addCaption(final, true);
      if (interim) addCaption(interim, false);
    };

    recognition.onerror = (e: any) => {
      if (e.error !== "aborted") {
        setInterimText("");
      }
    };

    recognition.onend = () => {
      if (listening) {
        try { recognition.start(); } catch {}
      }
    };

    try {
      recognition.start();
      return true;
    } catch {
      return false;
    }
  }, [addCaption, listening]);

  const stopWebSpeech = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (listening && Platform.OS === "web") {
      startWebSpeech();
    } else if (!listening) {
      stopWebSpeech();
    }
    return () => {
      if (!listening) stopWebSpeech();
    };
  }, [listening]);

  useEffect(() => {
    if (callActive) {
      timerRef.current = setInterval(() => {
        setTimer((t) => t + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setTimer(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callActive]);

  useEffect(() => {
    if (captionsWithInterim.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [captionsWithInterim.length]);

  const startCall = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCallActive(true);
    setCaptions([]);
    setInterimText("");
    setListening(true);
  };

  const endCall = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setListening(false);
    setCallActive(false);
    setMuted(false);
    setSpeakerOn(false);
  };

  const toggleMute = async () => {
    await Haptics.selectionAsync();
    setMuted((m) => {
      const next = !m;
      if (next) {
        setListening(false);
      } else {
        setListening(true);
      }
      return next;
    });
  };

  const toggleSpeaker = async () => {
    await Haptics.selectionAsync();
    setSpeakerOn((s) => !s);
  };

  const isListeningNow = listening && !muted;

  if (!callActive) {
    return (
      <View
        style={[
          styles.idleContainer,
          { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0), paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) },
        ]}
      >
        <StatusBar barStyle="light-content" backgroundColor={C.background} />

        <Animated.View entering={FadeIn.duration(600)} style={styles.idleContent}>
          <View style={styles.logoWrap}>
            <View style={styles.logoIcon}>
              <Ionicons name="call" size={36} color={C.primary} />
            </View>
            <View style={styles.logoIconBadge}>
              <MaterialCommunityIcons
                name="closed-caption"
                size={16}
                color={C.background}
              />
            </View>
          </View>

          <Text style={styles.appName}>CaptionCall</Text>
          <Text style={styles.appTagline}>
            Live closed captions for every conversation
          </Text>

          <View style={styles.featureList}>
            {[
              { icon: "mic-outline" as const, label: "Real-time speech recognition" },
              { icon: "text-outline" as const, label: "Instant caption display" },
              { icon: "time-outline" as const, label: "Full session transcript" },
            ].map((f) => (
              <View key={f.label} style={styles.featureRow}>
                <View style={styles.featureIconWrap}>
                  <Ionicons name={f.icon} size={18} color={C.primary} />
                </View>
                <Text style={styles.featureLabel}>{f.label}</Text>
              </View>
            ))}
          </View>

          <Pressable onPress={startCall} style={({ pressed }) => [styles.startBtn, pressed && { opacity: 0.85 }]}>
            <View style={styles.startBtnInner}>
              <Ionicons name="call" size={22} color={C.background} />
              <Text style={styles.startBtnText}>Start Captioning</Text>
            </View>
          </Pressable>

          <Text style={styles.idleHint}>
            Place your phone near the conversation{"\n"}or put the call on speaker
          </Text>
        </Animated.View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.callContainer,
        { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) },
      ]}
    >
      <StatusBar barStyle="light-content" backgroundColor={C.background} />

      <Animated.View entering={FadeIn.duration(400)} style={styles.callHeader}>
        <View style={styles.avatarWrap}>
          <PulseRing active={isListeningNow} />
          <View style={styles.avatar}>
            <Ionicons name="person" size={32} color={C.primary} />
          </View>
        </View>

        <View style={styles.callInfo}>
          <Text style={styles.callName}>Live Captions</Text>
          <View style={styles.callStatusRow}>
            <View style={[styles.liveDot, !isListeningNow && styles.liveDotPaused]} />
            <Text style={styles.callStatusText}>
              {muted ? "Microphone muted" : "Listening..."}
            </Text>
          </View>
          <TimerDisplay seconds={timer} />
        </View>
      </Animated.View>

      <View style={styles.waveformSection}>
        <Waveform active={isListeningNow} />
        {Platform.OS !== "web" && (
          <Text style={styles.nativeHint}>
            Best experience in browser with Web Speech API
          </Text>
        )}
      </View>

      <View style={styles.captionsContainer}>
        {captionsWithInterim.length === 0 ? (
          <Animated.View entering={FadeIn.duration(500)} style={styles.emptyCaption}>
            <Ionicons name="mic-outline" size={28} color={C.textMuted} />
            <Text style={styles.emptyCaptionText}>
              {muted ? "Unmute to start capturing captions" : "Start speaking — captions will appear here"}
            </Text>
          </Animated.View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={captionsWithInterim}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => (
              <CaptionBubble
                segment={item}
                isLast={index === captionsWithInterim.length - 1}
              />
            )}
            contentContainerStyle={styles.captionsList}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() =>
              flatListRef.current?.scrollToEnd({ animated: true })
            }
          />
        )}
      </View>

      <Animated.View
        entering={FadeInDown.duration(400)}
        style={[
          styles.controls,
          {
            paddingBottom:
              insets.bottom + (Platform.OS === "web" ? 34 : 16),
          },
        ]}
      >
        <View style={styles.controlsRow}>
          <ControlButton
            icon={
              <Ionicons
                name={muted ? "mic-off" : "mic"}
                size={24}
                color={muted ? C.caution : C.text}
              />
            }
            label={muted ? "Unmute" : "Mute"}
            onPress={toggleMute}
            active={muted}
          />

          <ControlButton
            icon={<Ionicons name="call" size={28} color="#fff" />}
            label="End"
            onPress={endCall}
            danger
            large
          />

          <ControlButton
            icon={
              <Ionicons
                name={speakerOn ? "volume-high" : "volume-medium"}
                size={24}
                color={speakerOn ? C.primary : C.text}
              />
            }
            label="Speaker"
            onPress={toggleSpeaker}
            active={speakerOn}
          />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  idleContainer: {
    flex: 1,
    backgroundColor: C.background,
    justifyContent: "center",
    alignItems: "center",
  },
  idleContent: {
    alignItems: "center",
    paddingHorizontal: 32,
    width: "100%",
    maxWidth: 400,
    gap: 0,
  },
  logoWrap: {
    position: "relative",
    marginBottom: 28,
  },
  logoIcon: {
    width: 80,
    height: 80,
    borderRadius: 22,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.cardBorder,
    justifyContent: "center",
    alignItems: "center",
  },
  logoIconBadge: {
    position: "absolute",
    bottom: -6,
    right: -6,
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: C.primary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: C.background,
  },
  appName: {
    fontFamily: "Inter_700Bold",
    fontSize: 30,
    color: C.text,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  appTagline: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: C.textSecondary,
    textAlign: "center",
    marginBottom: 36,
    lineHeight: 22,
  },
  featureList: {
    width: "100%",
    gap: 12,
    marginBottom: 40,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: C.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: C.cardBorder,
  },
  featureIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: C.primaryGlow,
    justifyContent: "center",
    alignItems: "center",
  },
  featureLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: C.text,
    flex: 1,
  },
  startBtn: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: C.primary,
    marginBottom: 20,
  },
  startBtnInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    paddingHorizontal: 24,
  },
  startBtnText: {
    fontFamily: "Inter_700Bold",
    fontSize: 17,
    color: C.background,
    letterSpacing: 0.2,
  },
  idleHint: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  callContainer: {
    flex: 1,
    backgroundColor: C.background,
  },
  callHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: C.cardBorder,
  },
  avatarWrap: {
    position: "relative",
    width: 64,
    height: 64,
    justifyContent: "center",
    alignItems: "center",
  },
  pulseRing: {
    position: "absolute",
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: C.primary,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.card,
    borderWidth: 2,
    borderColor: C.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  callInfo: {
    flex: 1,
    gap: 4,
  },
  callName: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    color: C.text,
    letterSpacing: -0.3,
  },
  callStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: C.primary,
  },
  liveDotPaused: {
    backgroundColor: C.caution,
  },
  callStatusText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
  },
  timerText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: C.primary,
    letterSpacing: 1,
  },
  waveformSection: {
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.cardBorder,
    gap: 6,
  },
  waveformRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 40,
  },
  waveBar: {
    width: 4,
    borderRadius: 2,
    backgroundColor: C.primary,
    minHeight: 4,
  },
  nativeHint: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: C.textMuted,
    textAlign: "center",
  },
  captionsContainer: {
    flex: 1,
    backgroundColor: C.background,
  },
  captionsList: {
    padding: 16,
    gap: 10,
    paddingBottom: 24,
  },
  captionBubble: {
    backgroundColor: C.captionBubble,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: C.captionBubbleBorder,
    gap: 4,
  },
  captionBubbleActive: {
    borderColor: C.primary,
    backgroundColor: C.primaryGlow,
  },
  captionText: {
    fontFamily: "Inter_500Medium",
    fontSize: 16,
    color: C.text,
    lineHeight: 24,
  },
  captionTextInterim: {
    color: C.interimCaption,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
  },
  captionTime: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: C.textMuted,
  },
  emptyCaption: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 40,
  },
  emptyCaptionText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textMuted,
    textAlign: "center",
    lineHeight: 22,
  },
  controls: {
    backgroundColor: C.surface,
    borderTopWidth: 1,
    borderTopColor: C.cardBorder,
    paddingTop: 20,
    paddingHorizontal: 24,
  },
  controlsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  controlWrap: {
    alignItems: "center",
    gap: 8,
  },
  controlBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.cardBorder,
    justifyContent: "center",
    alignItems: "center",
  },
  controlBtnLarge: {
    width: 68,
    height: 68,
    borderRadius: 34,
  },
  controlBtnActive: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    borderColor: "#F59E0B",
  },
  controlBtnDanger: {
    backgroundColor: C.destructive,
    borderColor: C.destructive,
  },
  controlLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: C.textSecondary,
  },
});
