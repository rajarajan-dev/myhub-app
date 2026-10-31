import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ScrollView,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  APP_NAME,
  APP_COLORS,
  ONBOARDING_LAYOUT,
  ONBOARDING_SLIDES,
} from "@/constants/app";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { getOnboardingCopy } from "@/localization/screens/onboarding";
import {
  clampSlideIndex,
  getPrimaryActionLabel,
  getConfiguredStartRoute,
  getSlideIndexFromOffset,
  hasCompletedOnboarding,
  persistOnboardingCompletion,
} from "./onboarding.logic";

export default function OnboardingScreen() {
  const { width } = useWindowDimensions();
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getOnboardingCopy(settings.language);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [storageChecked, setStorageChecked] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);

  useEffect(() => {
    let active = true;
    hasCompletedOnboarding(AsyncStorage)
      .then(async (completed) => {
        if (active && completed) {
          router.replace(await getConfiguredStartRoute(AsyncStorage));
        }
      })
      .catch(() => {
        // If storage is unavailable, keep onboarding accessible for this launch.
      })
      .finally(() => {
        if (active) setStorageChecked(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const goToSlide = useCallback(
    (index: number) => {
      const nextIndex = clampSlideIndex(index, ONBOARDING_SLIDES.length);
      scrollRef.current?.scrollTo({ x: nextIndex * width, animated: true });
      setCurrentSlide(nextIndex);
    },
    [width],
  );

  const finishOnboarding = useCallback(async () => {
    if (isFinishing) return;
    setIsFinishing(true);
    await persistOnboardingCompletion(AsyncStorage);
    router.replace(await getConfiguredStartRoute(AsyncStorage));
  }, [isFinishing]);

  const handleScrollEnd = useCallback(
    (event: { nativeEvent: { contentOffset: { x: number } } }) => {
      setCurrentSlide(
        getSlideIndexFromOffset(
          event.nativeEvent.contentOffset.x,
          width,
          ONBOARDING_SLIDES.length,
        ),
      );
    },
    [width],
  );

  const isLastSlide = currentSlide === ONBOARDING_SLIDES.length - 1;

  if (!storageChecked) return null;

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View className="flex-1">
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScrollEnd}
          scrollEventThrottle={16}
          accessibilityLabel={copy.screenReaderLabel}
          className="flex-1"
        >
          {ONBOARDING_SLIDES.map((slide, index) => (
            <View
              key={index}
              className="flex-1 items-center justify-center"
              style={{
                width,
                paddingHorizontal: ONBOARDING_LAYOUT.pageHorizontalPadding,
              }}
            >
              <Image
                source={slide.image}
                contentFit="contain"
                accessibilityLabel={copy.slides[index]![2]}
                style={{
                  width: Math.min(
                    slide.imageSize.width,
                    width - ONBOARDING_LAYOUT.pageHorizontalPadding * 2,
                  ),
                  height: slide.imageSize.height,
                }}
              />
              {index === 0 ? (
                <Text
                  variant="headlineSmall"
                  style={{
                    marginTop: ONBOARDING_LAYOUT.logoTitleSpacing,
                    color: theme.colors.onSurface,
                    textAlign: "center",
                  }}
                >
                  {APP_NAME}
                </Text>
              ) : null}
              <Text
                variant="titleLarge"
                style={{
                  marginTop:
                    index === 0
                      ? ONBOARDING_LAYOUT.logoTitleSpacing
                      : ONBOARDING_LAYOUT.titleSpacing,
                  color: theme.colors.onSurface,
                  fontFamily: "Inter_700Bold",
                  textAlign: "center",
                }}
              >
                {copy.slides[index]![0]}
              </Text>
              <Text
                variant="bodyMedium"
                style={{
                  marginTop: ONBOARDING_LAYOUT.descriptionSpacing,
                  maxWidth: ONBOARDING_LAYOUT.maximumDescriptionWidth,
                  color: theme.colors.onSurfaceVariant,
                  textAlign: "center",
                  lineHeight: 22,
                }}
              >
                {copy.slides[index]![1]}
              </Text>
            </View>
          ))}
        </ScrollView>

        <View
          style={{
            paddingHorizontal: ONBOARDING_LAYOUT.footerHorizontalPadding,
            paddingBottom: ONBOARDING_LAYOUT.footerBottomPadding,
            paddingTop: ONBOARDING_LAYOUT.footerTopPadding,
          }}
        >
          <View
            style={{
              marginBottom: ONBOARDING_LAYOUT.paginationBottomSpacing,
              gap: ONBOARDING_LAYOUT.paginationDotSize,
            }}
            className="flex-row items-center justify-center"
          >
            {ONBOARDING_SLIDES.map((_slide, index) => (
              <Button
                key={index}
                mode="text"
                accessibilityLabel={copy.goToSlide.replace("{number}", String(index + 1))}
                accessibilityState={{ selected: currentSlide === index }}
                compact
                onPress={() => goToSlide(index)}
                style={{
                  minWidth: 0,
                  width:
                    currentSlide === index
                      ? ONBOARDING_LAYOUT.activePaginationDotWidth
                      : ONBOARDING_LAYOUT.paginationDotSize,
                  height: ONBOARDING_LAYOUT.paginationDotSize,
                  paddingHorizontal: 0,
                  margin: 0,
                  borderRadius: ONBOARDING_LAYOUT.paginationDotSize,
                  backgroundColor: currentSlide === index
                    ? theme.colors.primary
                    : APP_COLORS.disabled,
                }}
                contentStyle={{
                  height: ONBOARDING_LAYOUT.paginationDotSize,
                  minHeight: ONBOARDING_LAYOUT.paginationDotSize,
                  paddingHorizontal: 0,
                }}
                labelStyle={{ display: "none" }}
              >
                {" "}
              </Button>
            ))}
          </View>

          <View style={{ gap: ONBOARDING_LAYOUT.buttonGap }} className="flex-row">
            {currentSlide > 0 ? (
              <Button
                mode="outlined"
                onPress={() => goToSlide(currentSlide - 1)}
                disabled={isFinishing}
                contentStyle={{ height: ONBOARDING_LAYOUT.buttonHeight }}
                style={{
                  flex: 1,
                  borderColor: theme.colors.outline,
                  borderRadius: ONBOARDING_LAYOUT.buttonBorderRadius,
                }}
              >
                {copy.back}
              </Button>
            ) : null}
            <Button
              mode="contained"
              onPress={isLastSlide ? finishOnboarding : () => goToSlide(currentSlide + 1)}
              disabled={isFinishing}
              contentStyle={{ height: ONBOARDING_LAYOUT.buttonHeight }}
              style={{ flex: 1, borderRadius: ONBOARDING_LAYOUT.buttonBorderRadius }}
            >
              {getPrimaryActionLabel(
                currentSlide,
                ONBOARDING_SLIDES.length,
                isFinishing,
                settings.language,
              )}
            </Button>
          </View>

          <Button
            mode="text"
            onPress={finishOnboarding}
            disabled={isFinishing}
            textColor={theme.colors.primary}
            style={{ alignSelf: "center", marginTop: 4 }}
          >
            {copy.skip}
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}
