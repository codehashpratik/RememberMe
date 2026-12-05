import React from 'react';
import {Alert, Linking, StatusBar, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Animated, {FadeInDown} from 'react-native-reanimated';
import {Colors, Fonts} from '../../themes/Themes';
import normalize from '../../utils/normalize';
import AnimatedPressable from '../../components/AnimatedPressable';

const SUPPORT_EMAIL = 'Pratickmajee@gmail.com';

const ContactUs = ({navigation}) => {
  const sendEmail = async () => {
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('RememberMe support')}`;
    try {
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert('Email support', `${error?.message || 'Please email us at'}\n${SUPPORT_EMAIL}`);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.canvas} />
      <View style={styles.page}>
        <Animated.View entering={FadeInDown.duration(360)} style={styles.topBar}>
          <AnimatedPressable style={styles.menuButton} onPress={() => navigation.openDrawer()} accessibilityLabel="Open menu">
            <Text style={styles.menuGlyph}>☰</Text>
          </AnimatedPressable>
          <Text style={styles.topTitle}>A note to us</Text>
          <View style={styles.topSpacer} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).springify().damping(18)} style={styles.heroCard}>
          <View style={styles.heroGlow} />
          <View style={styles.heroIcon}><Text style={styles.heroGlyph}>✉</Text></View>
          <Text style={styles.eyebrow}>WE’RE HERE TO HELP</Text>
          <Text style={styles.title}>Something on your mind?</Text>
          <Text style={styles.subtitle}>We read every note. Tell us what is working, what feels confusing, or what you would love to see next.</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).duration(380)} style={styles.contactCard}>
          <Text style={styles.fieldLabel}>EMAIL SUPPORT</Text>
          <Text style={styles.email}>{SUPPORT_EMAIL}</Text>
          <Text style={styles.responseNote}>For account, reminder, or app feedback.</Text>
          <AnimatedPressable style={styles.sendButton} onPress={sendEmail}>
            <Text style={styles.sendText}>Write us an email</Text>
            <Text style={styles.sendArrow}>↗</Text>
          </AnimatedPressable>
        </Animated.View>
        <Text style={styles.footerNote}>Thanks for helping RememberMe get better.</Text>
      </View>
    </SafeAreaView>
  );
};

const styles = {
  screen: {flex: 1, backgroundColor: Colors.canvas},
  page: {flex: 1, paddingHorizontal: normalize(20)},
  topBar: {height: normalize(50), flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  menuButton: {width: normalize(35), height: normalize(35), borderRadius: normalize(12), backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center'},
  menuGlyph: {fontSize: normalize(14), color: Colors.forest},
  topTitle: {fontFamily: Fonts.Poppins_Medium, color: Colors.ink, fontSize: normalize(10)},
  topSpacer: {width: normalize(35)},
  heroCard: {marginTop: normalize(19), padding: normalize(21), borderRadius: normalize(23), backgroundColor: Colors.forest, overflow: 'hidden'},
  heroGlow: {position: 'absolute', width: normalize(160), height: normalize(160), borderRadius: normalize(80), right: normalize(-70), top: normalize(-85), backgroundColor: 'rgba(255,255,255,0.06)'},
  heroIcon: {width: normalize(44), height: normalize(44), borderRadius: normalize(15), backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center', marginBottom: normalize(17)},
  heroGlyph: {fontSize: normalize(22), color: Colors.mint},
  eyebrow: {fontFamily: Fonts.Poppins_Medium, color: Colors.mint, fontSize: normalize(7), letterSpacing: 1.15},
  title: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.white, fontSize: normalize(19), marginTop: normalize(6)},
  subtitle: {fontFamily: Fonts.Poppins_Regular, color: 'rgba(255,255,255,0.72)', fontSize: normalize(9), lineHeight: normalize(15), marginTop: normalize(5)},
  contactCard: {backgroundColor: Colors.surface, padding: normalize(17), borderRadius: normalize(19), borderWidth: 1, borderColor: Colors.border, marginTop: normalize(13)},
  fieldLabel: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(7), letterSpacing: 1.1},
  email: {fontFamily: Fonts.Poppins_Medium, color: Colors.ink, fontSize: normalize(10), marginTop: normalize(7)},
  responseNote: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(8), marginTop: normalize(3)},
  sendButton: {height: normalize(42), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.forest, borderRadius: normalize(12), marginTop: normalize(14)},
  sendText: {fontFamily: Fonts.Poppins_Medium, color: Colors.white, fontSize: normalize(8)},
  sendArrow: {fontFamily: Fonts.Poppins_Regular, color: Colors.mint, fontSize: normalize(13), marginLeft: normalize(7)},
  footerNote: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, textAlign: 'center', fontSize: normalize(7), marginTop: normalize(15)},
};

export default ContactUs;
