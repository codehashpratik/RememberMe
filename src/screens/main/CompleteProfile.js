import React, {useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import Animated, {FadeInDown, FadeInUp} from 'react-native-reanimated';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import {Colors, Fonts} from '../../themes/Themes';
import normalize from '../../utils/normalize';
import showMessage from '../../utils/showMessage';
import TextInput1 from '../../components/TextInput1';
import ProfileAvatar from '../../components/ProfileAvatar';
import AnimatedPressable from '../../components/AnimatedPressable';

const AVATARS = ['🙂', '😄', '😎', '🤓', '🧠', '🌻', '🐼', '🚀'];

const CompleteProfile = ({onProfileComplete}) => {
  const [name, setName] = useState('');
  const [avatarEmoji, setAvatarEmoji] = useState('🙂');
  const [loading, setLoading] = useState(false);

  const handleSaveProfile = async () => {
    const fullName = name.trim();
    if (!fullName) {
      Alert.alert('Name needed', 'Add a name to personalize your reminders.');
      return;
    }

    const uid = auth().currentUser?.uid;
    if (!uid) {
      showMessage('Please sign in again to finish setup.');
      return;
    }

    setLoading(true);
    try {
      await firestore().collection('users').doc(uid).set(
        {
          fullName,
          avatarEmoji,
          createdAt: firestore.FieldValue.serverTimestamp(),
        },
        {merge: true},
      );

      await onProfileComplete?.();
      showMessage('Profile saved.');
    } catch (error) {
      showMessage('Could not save your profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.duration(420)} style={styles.intro}>
          <Text style={styles.eyebrow}>ONE LAST THING</Text>
          <Text style={styles.title}>Make it feel like yours.</Text>
          <Text style={styles.subtitle}>A name and a small detail help make your reminders feel more personal.</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).springify().damping(18)} style={styles.profileCard}>
          <View style={styles.avatarPreview}>
            <ProfileAvatar name={name} avatarEmoji={avatarEmoji} size={64} />
          </View>
          <Text style={styles.fieldLabel}>YOUR NAME</Text>
          <TextInput1 placeholder="What should we call you?" value={name} onChangeText={setName} returnKeyType="done" onSubmitEditing={handleSaveProfile} />
          <Text style={[styles.fieldLabel, styles.avatarLabel]}>CHOOSE A LOCAL AVATAR</Text>
          <View style={styles.avatarGrid}>
            {AVATARS.map((avatar, index) => (
              <Animated.View key={avatar} entering={FadeInUp.delay(140 + index * 35).duration(260)}>
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${avatar} avatar`}
                  onPress={() => setAvatarEmoji(avatar)}
                  style={[styles.avatarOption, avatarEmoji === avatar && styles.avatarOptionSelected]}
                >
                  <Text style={styles.avatarEmoji}>{avatar}</Text>
                  {avatarEmoji === avatar && <View style={styles.selectedDot}><Text style={styles.selectedCheck}>✓</Text></View>}
                </AnimatedPressable>
              </Animated.View>
            ))}
          </View>
        </Animated.View>

        <AnimatedPressable onPress={handleSaveProfile} disabled={loading} style={[styles.continueButton, loading && styles.buttonLoading]}>
          <Text style={styles.continueText}>{loading ? 'Saving…' : 'Continue'}</Text>
          {!loading && <Text style={styles.arrow}>→</Text>}
        </AnimatedPressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = {
  screen: {flex: 1, backgroundColor: Colors.canvas},
  content: {flexGrow: 1, justifyContent: 'center', paddingHorizontal: normalize(24), paddingVertical: normalize(35)},
  intro: {alignItems: 'center', marginBottom: normalize(20)},
  eyebrow: {fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(7), letterSpacing: 1.3},
  title: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: normalize(20), textAlign: 'center', marginTop: normalize(5)},
  subtitle: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(9), lineHeight: normalize(15), textAlign: 'center', marginTop: normalize(5), maxWidth: normalize(265)},
  profileCard: {backgroundColor: Colors.surface, borderRadius: normalize(22), borderWidth: 1, borderColor: Colors.border, padding: normalize(17), shadowColor: Colors.forest, shadowOpacity: 0.06, shadowRadius: 15, shadowOffset: {width: 0, height: 5}, elevation: 2},
  avatarPreview: {width: normalize(76), height: normalize(76), borderRadius: normalize(38), backgroundColor: Colors.mintSoft, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginBottom: normalize(15)},
  fieldLabel: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(7), letterSpacing: 1, marginLeft: '7%', marginBottom: normalize(2)},
  avatarLabel: {marginTop: normalize(17), marginLeft: 0, textAlign: 'center'},
  avatarGrid: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: normalize(5)},
  avatarOption: {width: normalize(43), height: normalize(43), borderRadius: normalize(15), borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.canvas, alignItems: 'center', justifyContent: 'center', margin: normalize(4)},
  avatarOptionSelected: {backgroundColor: Colors.mintSoft, borderColor: Colors.forestLight},
  avatarEmoji: {fontSize: normalize(22)},
  selectedDot: {position: 'absolute', right: normalize(-3), top: normalize(-3), width: normalize(13), height: normalize(13), borderRadius: normalize(7), backgroundColor: Colors.forest, alignItems: 'center', justifyContent: 'center'},
  selectedCheck: {fontFamily: Fonts.Poppins_Medium, color: Colors.white, fontSize: normalize(8), lineHeight: normalize(10)},
  continueButton: {height: normalize(48), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.forest, borderRadius: normalize(14), marginTop: normalize(16), shadowColor: Colors.forest, shadowOpacity: 0.17, shadowRadius: 12, shadowOffset: {width: 0, height: 5}, elevation: 3},
  buttonLoading: {opacity: 0.65},
  continueText: {fontFamily: Fonts.Poppins_Medium, color: Colors.white, fontSize: normalize(10)},
  arrow: {fontFamily: Fonts.Poppins_Regular, color: Colors.mint, fontSize: normalize(16), marginLeft: normalize(8), marginTop: normalize(-2)},
};

export default CompleteProfile;
