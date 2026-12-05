import React from 'react';
import {Image, StatusBar, Text, View} from 'react-native';
import Animated, {FadeInDown, FadeInUp, ZoomIn} from 'react-native-reanimated';
import {Colors, Fonts, Icons} from '../../themes/Themes';
import normalize from '../../utils/normalize';
import AnimatedPressable from '../../components/AnimatedPressable';

const Splash = ({navigation}) => (
  <View style={styles.screen}>
    <StatusBar translucent backgroundColor="transparent" barStyle="dark-content" />
    <View style={styles.topOrb} />
    <View style={styles.bottomOrb} />
    <Animated.View entering={FadeInDown.duration(430)} style={styles.brandRow}>
      <View style={styles.brandMark}><Text style={styles.brandCheck}>✓</Text></View>
      <Text style={styles.brandName}>RememberMe</Text>
    </Animated.View>
    <Animated.View entering={ZoomIn.delay(120).springify().damping(16)} style={styles.artworkWrap}>
      <Image source={Icons.splashBack} style={styles.artwork} />
      <View style={styles.artworkHalo} />
      <View style={styles.artworkPill}><Text style={styles.pillGlyph}>✦</Text><Text style={styles.pillText}>ONE THING AT A TIME</Text></View>
    </Animated.View>
    <Animated.View entering={FadeInUp.delay(180).duration(470)} style={styles.copyBlock}>
      <Text style={styles.eyebrow}>A LITTLE MORE ROOM TO BREATHE</Text>
      <Text style={styles.title}>Make time for what matters.</Text>
      <Text style={styles.subtitle}>Keep your plans close, your day clear, and your reminders right on time.</Text>
    </Animated.View>
    <Animated.View entering={FadeInUp.delay(300).springify().damping(18)} style={styles.footer}>
      <AnimatedPressable onPress={() => navigation.replace('SignIn')} style={styles.button}>
        <Text style={styles.buttonText}>Get started</Text>
        <Text style={styles.buttonArrow}>→</Text>
      </AnimatedPressable>
      <Text style={styles.freeNote}>Thoughtful planning, always free.</Text>
    </Animated.View>
  </View>
);

const styles = {
  screen: {flex: 1, backgroundColor: Colors.canvas, paddingHorizontal: normalize(25), paddingTop: normalize(54), paddingBottom: normalize(23), overflow: 'hidden'},
  topOrb: {position: 'absolute', width: normalize(230), height: normalize(230), borderRadius: normalize(115), backgroundColor: '#EAEFE4', top: normalize(-130), right: normalize(-95)},
  bottomOrb: {position: 'absolute', width: normalize(210), height: normalize(210), borderRadius: normalize(105), backgroundColor: '#EBF2EA', bottom: normalize(-124), left: normalize(-118)},
  brandRow: {flexDirection: 'row', alignItems: 'center', alignSelf: 'center'},
  brandMark: {width: normalize(25), height: normalize(25), borderRadius: normalize(9), alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.forest, marginRight: normalize(7)},
  brandCheck: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.mint, fontSize: normalize(14), lineHeight: normalize(18)},
  brandName: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: normalize(11), letterSpacing: 0.1},
  artworkWrap: {flex: 1, minHeight: normalize(235), maxHeight: normalize(375), alignItems: 'center', justifyContent: 'center', marginTop: normalize(16)},
  artworkHalo: {position: 'absolute', width: '78%', aspectRatio: 1, borderRadius: 999, backgroundColor: '#E7F1E6'},
  artwork: {width: '92%', height: '92%', resizeMode: 'contain', zIndex: 1},
  artworkPill: {position: 'absolute', left: normalize(2), bottom: normalize(24), flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, paddingHorizontal: normalize(10), paddingVertical: normalize(7), borderRadius: normalize(13), shadowColor: Colors.forest, shadowOpacity: 0.09, shadowRadius: 13, shadowOffset: {width: 0, height: 5}, elevation: 2},
  pillGlyph: {color: '#B98A3C', fontSize: normalize(11), marginRight: normalize(5)},
  pillText: {fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(6), letterSpacing: 0.6},
  copyBlock: {alignItems: 'center', paddingHorizontal: normalize(5)},
  eyebrow: {fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(7), letterSpacing: 1.1, textAlign: 'center'},
  title: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: normalize(23), lineHeight: normalize(31), textAlign: 'center', marginTop: normalize(8)},
  subtitle: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(10), lineHeight: normalize(16), textAlign: 'center', marginTop: normalize(7), maxWidth: normalize(275)},
  footer: {marginTop: normalize(24)},
  button: {height: normalize(49), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.forest, borderRadius: normalize(15), shadowColor: Colors.forest, shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: {width: 0, height: 6}, elevation: 4},
  buttonText: {fontFamily: Fonts.Poppins_Medium, color: Colors.white, fontSize: normalize(10)},
  buttonArrow: {fontFamily: Fonts.Poppins_Regular, color: Colors.mint, fontSize: normalize(16), marginLeft: normalize(8), marginTop: normalize(-1)},
  freeNote: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(7), textAlign: 'center', marginTop: normalize(10)},
};

export default Splash;
