import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {Colors, Fonts} from '../themes/Themes';
import AnimatedPressable from './AnimatedPressable';

const symbols = ['🙂', '😄', '😎', '🤓', '🧠', '🌻', '🐼', '🚀', '🦊', '🐯', '🪴', '🌙', '🎧', '🌊', '🦋', '🏔️'];
export const initialsKey = 'initials';
export const initialsFor = name => (name || '').trim().split(/\s+/).filter(Boolean)
  .slice(0, 2).map(word => Array.from(word)[0].toUpperCase()).join('') || 'Me';

export default function AvatarOptions({name, value, onChange}) {
  return (
    <View style={styles.grid}>
      {[initialsKey, ...symbols].map(option => {
        const selected = option === (value || initialsKey);
        const initials = option === initialsKey;
        const label = initials ? initialsFor(name) : option;
        return (
          <AnimatedPressable key={option} accessibilityRole="radio"
            accessibilityState={{checked: selected}}
            accessibilityLabel={initials ? 'Use my initials, ' + label : label}
            onPress={() => onChange(option)}
            style={[styles.tile, initials && styles.monogram, selected && styles.selected]}>
            <Text style={initials ? styles.letters : styles.symbol}>{label}</Text>
          </AnimatedPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginVertical: 12},
  tile: {width: 46, height: 46, borderRadius: 15, backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 2, alignItems: 'center', justifyContent: 'center'},
  monogram: {backgroundColor: Colors.forest},
  selected: {borderColor: '#B58842'},
  letters: {color: Colors.mint, fontFamily: Fonts.Poppins_SemiBold, fontSize: 17},
  symbol: {fontSize: 23},
});
