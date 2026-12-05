import React, {useRef} from 'react';
import {Pressable} from 'react-native';
import Animated, {useAnimatedStyle, useSharedValue, withSpring} from 'react-native-reanimated';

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
      style={[style, animatedStyle]}
    >
      {children}
    </ReanimatedPressable>
  );
};

export default AnimatedPressable;
