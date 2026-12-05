import React, {useEffect, useSyncExternalStore} from 'react';
import {AccessibilityInfo, Image, Platform, StyleSheet, Text, View} from 'react-native';
import Animated, {FadeInDown, FadeOut} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Colors, Fonts} from '../themes/Themes';
import {currentMessage, dismissMessage, subscribeToMessages} from '../utils/showMessage';

export default function ToastHost() {
  const message = useSyncExternalStore(subscribeToMessages, currentMessage);
  const {top} = useSafeAreaInsets();

  useEffect(() => {
    if (!message) return;
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message.text);
    const timer = setTimeout(() => dismissMessage(message.id), Math.max(3500, message.text.length * 65));
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <View pointerEvents="none" style={[styles.host, {top: top + 10}]}>
      {message && (
        <Animated.View key={message.id} entering={FadeInDown.duration(180)} exiting={FadeOut.duration(120)} style={styles.card}>
          <Image accessible={false} source={require('../assets/images/brand-mark.png')} style={styles.mark} />
          <Text accessibilityLiveRegion="polite" style={styles.text}>{message.text}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {position: 'absolute', left: 16, right: 16, alignItems: 'center', zIndex: 20},
  card: {maxWidth: 440, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12,
    paddingRight: 18, borderRadius: 18, backgroundColor: Colors.forest, borderWidth: 1,
    borderColor: '#64775F', elevation: 5, shadowColor: '#102A20', shadowOpacity: 0.18,
    shadowRadius: 9, shadowOffset: {width: 0, height: 4}},
  mark: {width: 32, height: 32, borderRadius: 10},
  text: {flexShrink: 1, color: '#FFF7E7', fontFamily: Fonts.Poppins_Medium, fontSize: 14},
});
