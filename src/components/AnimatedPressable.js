import React from 'react';
import {Pressable} from 'react-native';
import Animated, {useAnimatedStyle, useSharedValue, withSpring} from 'react-native-reanimated';

const ReanimatedPressable = Animated.createAnimatedComponent(Pressable);

const AnimatedPressable = ({children, onPressIn, onPressOut, style, disabled, ...props}) => {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  return (
    <ReanimatedPressable
      {...props}
      disabled={disabled}
      onPressIn={event => {
        if (!disabled) scale.value = withSpring(0.96, {damping: 17, stiffness: 260});
        onPressIn?.(event);
      }}
      onPressOut={event => {
        scale.value = withSpring(1, {damping: 15, stiffness: 220});
        onPressOut?.(event);
      }}
      style={[style, animatedStyle]}
    >
      {children}
    </ReanimatedPressable>
  );
};

export default AnimatedPressable;
