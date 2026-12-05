import React from 'react';
import {ScrollView, StatusBar, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Animated, {FadeInDown} from 'react-native-reanimated';
import {Colors, Fonts} from '../../themes/Themes';
import normalize from '../../utils/normalize';
import AnimatedPressable from '../../components/AnimatedPressable';

const TERMS = [
  ['1. Use of the app', 'RememberMe is a task management application that helps you organize your daily activities. You agree to use the app only for lawful purposes.'],
  ['2. User accounts', 'You are responsible for maintaining the confidentiality of your account and all activities under it. Ensure your login details are secure.'],
  ['3. Data & privacy', 'We may store your basic information and task data to provide app functionality. Your data is not sold to third parties.'],
  ['4. User content', 'You retain ownership of your tasks and data. However, we are not responsible for any data loss.'],
  ['5. App availability', 'We do not guarantee uninterrupted access. Features may be updated or modified at any time.'],
  ['6. Prohibited activities', 'You agree not to misuse the app, attempt hacking, or engage in harmful activities.'],
  ['7. Limitation of liability', 'The app is provided “as is” without warranties. We are not responsible for damages arising from its use.'],
  ['8. Termination', 'We may suspend or terminate your account if you violate these terms.'],
  ['9. Changes to terms', 'We may update these terms from time to time. Continued use means you accept the changes.'],
  ['10. Contact us', 'For any questions, contact us at Pratickmajee@gmail.com.'],
];

const TermsandConditions = ({navigation}) => (
  <SafeAreaView style={styles.screen}>
    <StatusBar barStyle="dark-content" backgroundColor={Colors.canvas} />
    <View style={styles.page}>
      <Animated.View entering={FadeInDown.duration(350)} style={styles.topBar}>
        <AnimatedPressable onPress={() => navigation.openDrawer()} style={styles.menuButton} accessibilityLabel="Open menu">
          <Text style={styles.menuGlyph}>☰</Text>
        </AnimatedPressable>
        <Text style={styles.topTitle}>The details</Text>
        <View style={styles.topSpacer} />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(70).springify().damping(18)} style={styles.introCard}>
        <View style={styles.documentIcon}><Text style={styles.documentGlyph}>§</Text></View>
        <View style={styles.introCopy}>
          <Text style={styles.eyebrow}>REMEMBERME</Text>
          <Text style={styles.title}>Terms & conditions</Text>
          <Text style={styles.date}>Effective date · 2026</Text>
        </View>
      </Animated.View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.termsContent} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.delay(130).duration(350)} style={styles.leadCard}>
          <Text style={styles.leadText}>Welcome to RememberMe. By using this app, you agree to the following terms and conditions. Please read them carefully.</Text>
        </Animated.View>
        {TERMS.map(([heading, paragraph], index) => (
          <Animated.View key={heading} entering={FadeInDown.delay(160 + Math.min(index * 22, 180)).duration(340)} style={styles.termCard}>
            <View style={styles.termIndex}><Text style={styles.indexText}>{String(index + 1).padStart(2, '0')}</Text></View>
            <View style={styles.termCopy}>
              <Text style={styles.heading}>{heading}</Text>
              <Text style={styles.paragraph}>{paragraph}</Text>
            </View>
          </Animated.View>
        ))}
        <View style={{height: normalize(25)}} />
      </ScrollView>
    </View>
  </SafeAreaView>
);

const styles = {
  screen: {flex: 1, backgroundColor: Colors.canvas},
  page: {flex: 1, paddingHorizontal: normalize(18)},
  topBar: {height: normalize(48), flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  menuButton: {width: normalize(35), height: normalize(35), borderRadius: normalize(12), backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center'},
  menuGlyph: {fontSize: normalize(14), color: Colors.forest},
  topTitle: {fontFamily: Fonts.Poppins_Medium, color: Colors.ink, fontSize: normalize(10)},
  topSpacer: {width: normalize(35)},
  introCard: {flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.forest, padding: normalize(15), borderRadius: normalize(19), marginTop: normalize(4), marginBottom: normalize(12)},
  documentIcon: {width: normalize(42), height: normalize(42), borderRadius: normalize(14), backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center'},
  documentGlyph: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.mint, fontSize: normalize(20)},
  introCopy: {marginLeft: normalize(11)},
  eyebrow: {fontFamily: Fonts.Poppins_Medium, color: Colors.mint, fontSize: normalize(6), letterSpacing: 1.1},
  title: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.white, fontSize: normalize(12), marginTop: normalize(2)},
  date: {fontFamily: Fonts.Poppins_Regular, color: 'rgba(255,255,255,0.65)', fontSize: normalize(7), marginTop: normalize(2)},
  scroll: {flex: 1},
  termsContent: {paddingBottom: normalize(12)},
  leadCard: {backgroundColor: Colors.mintSoft, borderRadius: normalize(14), padding: normalize(13), marginBottom: normalize(9)},
  leadText: {fontFamily: Fonts.Poppins_Regular, color: Colors.forest, fontSize: normalize(8), lineHeight: normalize(14)},
  termCard: {flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: normalize(14), borderWidth: 1, borderColor: Colors.border, padding: normalize(11), marginBottom: normalize(7)},
  termIndex: {width: normalize(28), height: normalize(28), borderRadius: normalize(10), backgroundColor: Colors.canvas, alignItems: 'center', justifyContent: 'center', marginRight: normalize(9)},
  indexText: {fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(7)},
  termCopy: {flex: 1},
  heading: {fontFamily: Fonts.Poppins_Medium, color: Colors.ink, fontSize: normalize(8)},
  paragraph: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(7), lineHeight: normalize(12), marginTop: normalize(3)},
};

export default TermsandConditions;
