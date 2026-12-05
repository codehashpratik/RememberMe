import React, {useEffect, useState} from 'react';
import {AppState, StyleSheet, Text, View} from 'react-native';
import Animated, {FadeIn, ReduceMotion} from 'react-native-reanimated';
import {Colors, Fonts} from '../themes/Themes';
import {taskQuotes} from '../data/taskQuotes';

const quoteEntrance = FadeIn.duration(450).reduceMotion(ReduceMotion.System);

export default function DidYouKnow({active = true}) {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * taskQuotes.length));
  useEffect(() => {
    if (!active) return;
    let timer;
    const updateTimer = state => {
      clearInterval(timer);
      if (state === 'active') {
        timer = setInterval(() => {
          // Every other quote is eligible; never repeat the one currently shown.
          setIndex(previous => (previous + 1 + Math.floor(Math.random() * (taskQuotes.length - 1))) % taskQuotes.length);
        }, 30000);
      }
    };
    updateTimer(AppState.currentState);
    const subscription = AppState.addEventListener('change', updateTimer);
    return () => {clearInterval(timer); subscription.remove();};
  }, [active]);

  return <View style={styles.card}>
    <View style={styles.icon} accessible={false}><Text style={styles.spark}>✦</Text></View>
    <View style={styles.copy}>
      <Text style={styles.label}>A LITTLE PERSPECTIVE</Text>
      <Animated.View key={index} entering={quoteEntrance}>
        <Text style={styles.quote}>{taskQuotes[index]}</Text>
      </Animated.View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  card: {flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 12, paddingVertical: 10, marginTop: 12, borderRadius: 18, backgroundColor: '#F1F4EA', borderWidth: 1, borderColor: '#E4EADB'},
  icon: {width: 28, height: 28, borderRadius: 10, backgroundColor: '#E6EBD9', alignItems: 'center', justifyContent: 'center', marginRight: 11},
  spark: {color: Colors.forestLight, fontSize: 18},
  copy: {flex: 1},
  label: {fontFamily: Fonts.Poppins_Medium, fontSize: 9, letterSpacing: 1.3, color: Colors.forestLight, marginBottom: 3},
  quote: {fontFamily: Fonts.Poppins_Regular, fontSize: 12, lineHeight: 19, color: Colors.ink},
});
