import React, {useCallback, useEffect, useState} from 'react';
import {StyleSheet} from 'react-native';
import Animated, {
  Easing, FadeOut, interpolate, runOnJS, useAnimatedStyle,
  useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import ToastHost from './src/components/ToastHost';
import NavigationHandler from './src/navigation/NavigationHandler';
import BrandWordmark from './src/components/BrandWordmark';
import {Colors} from './src/themes/Themes';

export default function App() {
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [finished, setFinished] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const phase = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    phase.value = withTiming(1, {duration: 920, easing: Easing.inOut(Easing.cubic)}, done => {
      if (done) runOnJS(setFinished)(true);
    });
  }, [phase, reducedMotion]);

  const flight = useAnimatedStyle(() => ({
    transform: [{translateY: interpolate(phase.value, [0, 0.8, 1], [0, -22, -20])}],
  }));
  const lettering = useAnimatedStyle(() => ({
    opacity: interpolate(phase.value, [0, 0.3, 0.85, 1], [0.75, 0.75, 1, 1]),
    transform: [{translateY: interpolate(phase.value, [0, 1], [12, 0])}],
  }));

  return (
    <GestureHandlerRootView style={styles.root}>
    <SafeAreaProvider style={styles.root}>
      <NavigationHandler onReady={onReady} />
      {!reducedMotion && !(ready && finished) && (
        <Animated.View style={styles.launch} exiting={FadeOut.duration(200)}>
          <Animated.View style={flight}>
            <Animated.View style={lettering}>
              <BrandWordmark dark size={32} />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      )}
      <ToastHost />
    </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  launch: {...StyleSheet.absoluteFillObject, backgroundColor: Colors.forest, alignItems: 'center', justifyContent: 'center'},
});
