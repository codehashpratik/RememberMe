import React from 'react';
import {Text, View} from 'react-native';
import {Colors, Fonts} from '../themes/Themes';

const ProfileAvatar = ({name = '', avatarEmoji = '', size = 60}) => {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');

  return (
    <View
      style={{
        width: size,
        height: size,
        alignSelf: 'center',
        borderRadius: size / 2,
        backgroundColor: Colors.mintSoft,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.88)',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Text
        style={{
          fontSize: avatarEmoji ? size * 0.48 : size * 0.32,
          fontFamily: Fonts.Poppins_SemiBold,
          color: Colors.forest,
        }}
      >
        {avatarEmoji || initials || '🙂'}
      </Text>
    </View>
  );
};

export default ProfileAvatar;
