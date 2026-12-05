import React, {useEffect, useState} from 'react';
import {Modal, Text, View} from 'react-native';
import Animated, {FadeInDown, ZoomIn} from 'react-native-reanimated';
import {Colors, Fonts} from '../themes/Themes';
import normalize from '../utils/normalize';
import AnimatedPressable from './AnimatedPressable';

const AVATARS = ['🙂', '😄', '😎', '🤓', '🧠', '🌻', '🐼', '🚀'];

const AvatarPickerModal = ({isVisible, onClose, onAvatarSelect, currentAvatar}) => {
  const [selectedAvatar, setSelectedAvatar] = useState(currentAvatar || AVATARS[0]);

  useEffect(() => {
    if (isVisible) setSelectedAvatar(currentAvatar || AVATARS[0]);
  }, [currentAvatar, isVisible]);

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View entering={FadeInDown.duration(250)} style={styles.container}>
          <Animated.View entering={ZoomIn.delay(60).springify()} style={styles.titleMark}><Text style={styles.titleGlyph}>✦</Text></Animated.View>
          <Text style={styles.eyebrow}>MAKE IT YOURS</Text>
          <Text style={styles.title}>Choose an avatar</Text>
          <View style={styles.grid}>
            {AVATARS.map(avatar => (
              <AnimatedPressable
                key={avatar}
                accessibilityRole="button"
                accessibilityLabel={`Select ${avatar} avatar`}
                onPress={() => setSelectedAvatar(avatar)}
                style={[
                  styles.avatar,
                  selectedAvatar === avatar && styles.selected,
                ]}
              >
                <Text style={styles.emoji}>{avatar}</Text>
              </AnimatedPressable>
            ))}
          </View>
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
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = {
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(17,36,31,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: normalize(20),
  },
  container: {
    width: '100%',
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
