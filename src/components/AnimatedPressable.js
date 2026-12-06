import React, {useEffect, useRef} from 'react';
import {Pressable, StyleSheet} from 'react-native';
import Animated, {interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming} from 'react-native-reanimated';

const ReanimatedPressable = Animated.createAnimatedComponent(Pressable);

const AnimatedPressable = ({children, onPress, onPressIn, onPressOut, style, disabled, ...props}) => {
  const pending = useRef(false);
  const handlePress = async event => {
    if (pending.current || !onPress) return;
    pending.current = true;
    try {
      await onPress(event);
    } finally {
      pending.current = false;
    }
  };
  const scale = useSharedValue(1);
  const resolved = StyleSheet.flatten(style) || {};
  const previousColor = useRef(resolved.backgroundColor);
  const fromColor = useSharedValue(resolved.backgroundColor || 'transparent');
  const toColor = useSharedValue(resolved.backgroundColor || 'transparent');
  const tint = useSharedValue(1);
  useEffect(() => {
    if (resolved.backgroundColor && previousColor.current !== resolved.backgroundColor) {
      fromColor.value = previousColor.current || resolved.backgroundColor;
      toColor.value = resolved.backgroundColor;
      previousColor.current = resolved.backgroundColor;
      tint.value = 0;
      tint.value = withTiming(1, {duration: 180});
    }
  }, [resolved.backgroundColor, fromColor, toColor, tint]);
  const colorStyle = useAnimatedStyle(() => ({backgroundColor: interpolateColor(tint.value, [0, 1], [fromColor.value, toColor.value])}));
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  return (
    <ReanimatedPressable
      {...props}
      disabled={disabled}
      onPress={handlePress}
      onPressIn={event => {
        if (!disabled) scale.value = withSpring(0.98, {damping: 17, stiffness: 260, overshootClamping: true});
        onPressIn?.(event);
      }}
      onPressOut={event => {
        scale.value = withSpring(1, {damping: 15, stiffness: 220, overshootClamping: true});
        onPressOut?.(event);
      }}
      style={[style, resolved.backgroundColor ? colorStyle : null, animatedStyle]}
    >
      {children}
    </ReanimatedPressable>
  );
};

export default AnimatedPressable;
