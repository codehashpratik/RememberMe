import Motion from 'react-native-reanimated';
import {enter, pop} from './motion';
import React, {useLayoutEffect, useState} from 'react';
import {Modal, ScrollView, Text, View} from 'react-native';
import {Colors, Fonts} from '../themes/Themes';
import normalize from '../utils/normalize';
import AnimatedPressable from './AnimatedPressable';

import AvatarOptions, {initialsKey} from './AvatarOptions';

const AvatarPickerModal = ({isVisible, onClose, onAvatarSelect, currentAvatar, name}) => {
  const [selectedAvatar, setSelectedAvatar] = useState(currentAvatar || initialsKey);

  useLayoutEffect(() => {
    if (isVisible) setSelectedAvatar(currentAvatar || initialsKey);
  }, [currentAvatar, isVisible]);

  return (
    <Modal
      statusBarTranslucent
      visible={isVisible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Motion.View entering={enter[0]} style={styles.container}>
          <Motion.View entering={pop} style={styles.titleMark}><Text style={styles.titleGlyph}>✦</Text></Motion.View>
          <Text style={styles.eyebrow}>MAKE IT YOURS</Text>
          <Text style={styles.title}>Choose an avatar</Text>
          <ScrollView style={styles.options}><AvatarOptions name={name} value={selectedAvatar} onChange={setSelectedAvatar} /></ScrollView>
          <AnimatedPressable
            style={styles.button}
            onPress={() => {
              onAvatarSelect(selectedAvatar);
              onClose();
            }}
          >
            <Text style={styles.buttonText}>Save avatar</Text>
          </AnimatedPressable>
          <AnimatedPressable style={styles.cancel} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </AnimatedPressable>
        </Motion.View>
      </View>
    </Modal>
  );
};

const styles = {
  options: {flexShrink: 1},
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(17,36,31,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: normalize(20),
  },
  container: {
    width: '100%', maxHeight: '94%',
    backgroundColor: Colors.canvas,
    borderRadius: normalize(22),
    padding: normalize(18),
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  titleMark: {
    width: normalize(40),
    height: normalize(40),
    borderRadius: normalize(14),
    backgroundColor: Colors.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: normalize(7),
  },
  titleGlyph: {fontSize: normalize(20), color: Colors.forestLight},
  eyebrow: {
    fontFamily: Fonts.Poppins_Medium,
    fontSize: normalize(6),
    letterSpacing: 1.1,
    color: Colors.forestLight,
    textAlign: 'center',
    marginBottom: normalize(2),
  },
  title: {
    fontFamily: Fonts.Poppins_SemiBold,
    fontSize: normalize(13),
    color: Colors.ink,
    textAlign: 'center',
    marginBottom: normalize(16),
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  avatar: {
    width: normalize(54),
    height: normalize(54),
    borderRadius: normalize(16),
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    margin: normalize(5),
  },
  selected: {borderColor: Colors.forestLight, backgroundColor: Colors.mintSoft},
  emoji: {fontSize: normalize(26)},
  button: {
    backgroundColor: Colors.forest,
    padding: normalize(11),
    borderRadius: normalize(12),
    alignItems: 'center',
    marginTop: normalize(12),
  },
  buttonText: {
    color: Colors.white,
    fontFamily: Fonts.Poppins_Medium,
    fontSize: normalize(9),
  },
  cancel: {alignItems: 'center', paddingTop: normalize(10), paddingHorizontal: normalize(12), paddingVertical: normalize(6)},
  cancelText: {
    color: Colors.muted,
    fontFamily: Fonts.Poppins_Regular,
    fontSize: normalize(8),
  },
};

export default AvatarPickerModal;
