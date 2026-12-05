import {initialsFor, initialsKey} from './AvatarOptions';
import React from 'react';
import {Text, View} from 'react-native';
import {Colors, Fonts} from '../themes/Themes';

const ProfileAvatar = ({name = '', avatarEmoji = '', size = 60}) => {
  const monogram = !avatarEmoji || avatarEmoji === initialsKey;
  return (
    <View
      style={{
        width: size,
        height: size,
        alignSelf: 'center',
        borderRadius: size / 2,
        backgroundColor: monogram ? Colors.forest : Colors.mintSoft,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.88)',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Text
        style={{
          fontSize: monogram ? size * 0.32 : size * 0.48,
          fontFamily: Fonts.Poppins_SemiBold,
          color: monogram ? Colors.mint : Colors.forest,
        }}
      >
        {monogram ? initialsFor(name) : avatarEmoji}
      </Text>
    </View>
  );
};

export default ProfileAvatar;
