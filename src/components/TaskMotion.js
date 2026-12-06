import React, {useEffect, useRef} from 'react';
import {AppState, Text, View, Vibration} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {cancelAnimation, FadeIn, LinearTransition, runOnJS, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming} from 'react-native-reanimated';
import Svg, {Circle, Path} from 'react-native-svg';
import {Colors} from '../themes/Themes';
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

export function ProgressRing({progress, children, size = 190}) {
  const value = useSharedValue(0);
  useEffect(() => {value.value = withTiming(progress, {duration: 700});}, [progress, value]);
  const circumference = 2 * Math.PI * (size / 2 - 8);
  const props = useAnimatedProps(() => ({strokeDashoffset: circumference * (1 - value.value)}));
  return <View style={{width: size, height: size, alignItems: 'center', justifyContent: 'center'}}>
    <Svg width={size} height={size} style={{position: 'absolute'}}><Circle cx={size / 2} cy={size / 2} r={size / 2 - 8} stroke="#416259" strokeWidth={4} fill="none" /><AnimatedCircle animatedProps={props} cx={size / 2} cy={size / 2} r={size / 2 - 8} stroke={Colors.gold} strokeWidth={4} fill="none" strokeDasharray={`${circumference} ${circumference}`} strokeLinecap="round" rotation={-90} origin={`${size / 2}, ${size / 2}`} /></Svg>{children}
  </View>;
}
export function BreathingView({active, children, style}) {
  const scale = useSharedValue(1);
  const reduced = useReducedMotion();
  useEffect(() => {
    const update = state => {cancelAnimation(scale); scale.value = active && !reduced && state === 'active' ? withRepeat(withSequence(withTiming(1.025, {duration: 2200}), withTiming(1, {duration: 2200})), -1) : 1;};
    update(AppState.currentState);
    const sub = AppState.addEventListener('change', update);
    return () => {sub.remove(); cancelAnimation(scale);};
  }, [active, reduced, scale]);
  const motion = useAnimatedStyle(() => ({transform: [{scale: scale.value}, {translateY: (1 - scale.value) * 120}]}));
  return <Animated.View style={[style, motion]}>{children}</Animated.View>;
}
export function DrawCheck() {
  const value = useSharedValue(30);
  useEffect(() => {value.value = withTiming(0, {duration: 350});}, [value]);
  const props = useAnimatedProps(() => ({strokeDashoffset: value.value}));
  return <Svg width={28} height={28} viewBox="0 0 28 28"><AnimatedPath animatedProps={props} d="M5 14 L11 20 L23 7" fill="none" stroke={Colors.forest} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="30 30" /></Svg>;
}
export function EmptyIllustration({active}) {
  return <BreathingView active={active} style={{padding: 14, borderRadius: 18, backgroundColor: Colors.mintSoft}}><View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}><DrawCheck /><View><View style={{width: 46, height: 4, borderRadius: 2, backgroundColor: '#8EB4A2', marginBottom: 7}} /><View style={{width: 30, height: 4, borderRadius: 2, backgroundColor: '#BDCEBF'}} /></View></View></BreathingView>;
}
export function SwipeTask({children, onComplete, onReschedule, disabled}) {
  const x = useSharedValue(0);
  const crossed = useSharedValue(false);
  const busy = useRef(false);
  const act = async direction => {if (busy.current) return; busy.current = true; try {await (direction > 0 ? onComplete() : onReschedule());} finally {busy.current = false;}};
  const buzz = () => Vibration.vibrate(12);
  const gesture = Gesture.Pan().enabled(!disabled).activeOffsetX([-22, 22]).failOffsetY([-12, 12]).onUpdate(event => {
    x.value = Math.max(-130, Math.min(130, event.translationX));
    if (Math.abs(x.value) >= 95 && !crossed.value) {crossed.value = true; runOnJS(buzz)();}
    if (Math.abs(x.value) < 95) crossed.value = false;
  }).onEnd(() => {if (Math.abs(x.value) >= 95) runOnJS(act)(x.value);}).onFinalize(() => {x.value = withSpring(0, {damping: 20}); crossed.value = false;});
  const motion = useAnimatedStyle(() => ({transform: [{translateX: x.value}]}));
  const backdrop = useAnimatedStyle(() => ({opacity: Math.min(1, Math.abs(x.value) / 70)}));
  return <View><Animated.View pointerEvents="none" style={[{position: 'absolute', top: 12, bottom: 0, left: 16, right: 16, borderRadius: 20, backgroundColor: Colors.mintSoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16}, backdrop]}><Text style={{color: Colors.forest}}>✓ Done</Text><Text style={{color: Colors.forest}}>◷ Move</Text></Animated.View><GestureDetector gesture={gesture}><Animated.View style={motion}>{children}</Animated.View></GestureDetector></View>;
}
export function Celebration() {
  return <Animated.View entering={FadeIn} pointerEvents="none" style={{position: 'absolute', top: 90, left: 20, right: 20, alignItems: 'center', padding: 16, borderRadius: 20, backgroundColor: Colors.mintSoft}}><Text style={{color: Colors.forest}}>✦  Today’s tasks complete!  ✦</Text>{Array.from({length: 12}, (_, i) => <Confetti key={i} index={i} />)}</Animated.View>;
}
function Confetti({index}) {
  const value = useSharedValue(0);
  useEffect(() => {value.value = withTiming(1, {duration: 1500});}, [value]);
  const style = useAnimatedStyle(() => ({opacity: 1 - value.value, transform: [{translateX: (index - 5.5) * 22 * value.value}, {translateY: 100 * value.value}, {rotate: `${index * 90 * value.value}deg`}]}));
  return <Animated.View style={[{position: 'absolute', top: 15, width: 6, height: 10, backgroundColor: index % 2 ? Colors.gold : Colors.forestLight}, style]} />;
}
export function ExpandableDetails({children}) {return <Animated.View entering={FadeIn.duration(180)} layout={LinearTransition.duration(220)}>{children}</Animated.View>;}
