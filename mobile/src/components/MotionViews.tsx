import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const FLUID_EASING = Easing.inOut(Easing.ease);

export const fluidLayoutTransition = LinearTransition.duration(220).easing(FLUID_EASING);
export const fluidFadeIn = FadeIn.duration(200).easing(FLUID_EASING);
export const fluidFadeOut = FadeOut.duration(160).easing(FLUID_EASING);

interface FluidPressableProps extends PressableProps {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
}

export function FluidPressable({
  children,
  style,
  scaleTo = 0.97,
  onPressIn,
  onPressOut,
  ...rest
}: FluidPressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        {...rest}
        style={style}
        onPressIn={(e) => {
          scale.value = withTiming(scaleTo, { duration: 140, easing: FLUID_EASING });
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          scale.value = withTiming(1, { duration: 160, easing: FLUID_EASING });
          onPressOut?.(e);
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export function FluidSection({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View
      entering={fluidFadeIn}
      exiting={fluidFadeOut}
      layout={fluidLayoutTransition}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
