import React from 'react';
import {Image, Platform, StyleSheet, Text, View} from 'react-native';
import {Colors} from '../themes/Themes';

export default function BrandWordmark({dark = false, size = 22}) {
  const iconSize = Math.round(size * 1.35);
  return (
    <View style={styles.row}>
      <Image
        accessible={false}
        source={require('../assets/images/brand-mark.png')}
        style={{width: iconSize, height: iconSize, borderRadius: iconSize / 4}}
      />
      <Text style={[styles.name, {fontSize: size, color: dark ? '#FFF5DC' : Colors.ink}]}>
        RememberMe
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 8},
  name: {fontFamily: Platform.select({ios: 'Georgia', android: 'serif', default: 'serif'}), fontWeight: '700', letterSpacing: -0.5, flexShrink: 1},
});
