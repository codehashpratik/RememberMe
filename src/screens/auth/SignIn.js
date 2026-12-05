import React, {useRef, useState} from 'react';
import {KeyboardAvoidingView, Platform, ScrollView, StatusBar, Text, View} from 'react-native';
import Animated, {FadeInDown, FadeInUp} from 'react-native-reanimated';
import auth from '@react-native-firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useDispatch} from 'react-redux';
import {Colors, Fonts} from '../../themes/Themes';
import normalize from '../../utils/normalize';
import TextInput1 from '../../components/TextInput1';
import AnimatedPressable from '../../components/AnimatedPressable';
import showMessage from '../../utils/showMessage';
import {signInSuccess} from '../../redux/reducer/AuthReducer';

const SignIn = ({navigation}) => {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [loading, setLoading] = useState(false);
  const passRef = useRef();
  const dispatch = useDispatch();

  const validation = async () => {
    if (!email.trim()) return showMessage('Please enter your email.');
    if (!pass) return showMessage('Please enter your password.');
    setLoading(true);
    try {
      await auth().signInWithEmailAndPassword(email.trim(), pass);
      const token = auth().currentUser?.uid;
      if (!token) throw new Error('Could not verify your account. Please try again.');
      await AsyncStorage.setItem('USER_TOKEN', token);
      dispatch(signInSuccess(token));
    } catch (error) {
      showMessage(error?.code === 'auth/too-many-requests'
        ? 'Too many attempts. Please wait a moment and try again.'
        : 'We could not sign you in. Check your email and password.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email.trim()) return showMessage('Enter your email first and we will send a reset link.');
    try {
      await auth().sendPasswordResetEmail(email.trim());
      showMessage('Password reset link sent. Check your inbox.');
    } catch (_error) {
      showMessage('Could not send a reset link. Check the email and try again.');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar translucent backgroundColor="transparent" barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Animated.View entering={FadeInDown.duration(400)} style={styles.brandRow}>
          <View style={styles.brandMark}><Text style={styles.brandCheck}>✓</Text></View>
          <Text style={styles.brandName}>RememberMe</Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(80).duration(430)} style={styles.intro}>
          <View style={styles.welcomeArt}>
            <Text style={styles.welcomeGlyph}>✦</Text>
            <View style={styles.artDotOne} />
            <View style={styles.artDotTwo} />
          </View>
          <Text style={styles.eyebrow}>GOOD TO HAVE YOU BACK</Text>
          <Text style={styles.title}>Pick up where you left off.</Text>
          <Text style={styles.subtitle}>Your day is waiting, one thoughtful step at a time.</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(160).springify().damping(18)} style={styles.formCard}>
          <Text style={styles.fieldLabel}>EMAIL ADDRESS</Text>
          <TextInput1 placeholder="you@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" returnKeyType="next" onSubmitEditing={() => passRef.current?.focus()} />
          <Text style={[styles.fieldLabel, styles.passwordLabel]}>PASSWORD</Text>
          <TextInput1 secureTextEntry placeholder="Your password" value={pass} refer={passRef} onChangeText={setPass} returnKeyType="done" onSubmitEditing={validation} />
          <AnimatedPressable onPress={handlePasswordReset} style={styles.forgotButton}>
            <Text style={styles.forgotText}>Forgot password?</Text>
          </AnimatedPressable>
        </Animated.View>

        <AnimatedPressable onPress={validation} disabled={loading} style={[styles.button, loading && styles.buttonLoading]}>
          <Text style={styles.buttonText}>{loading ? 'Signing in…' : 'Sign in'}</Text>
          {!loading && <Text style={styles.buttonArrow}>→</Text>}
        </AnimatedPressable>

        <Animated.View entering={FadeInUp.delay(240).duration(360)} style={styles.footer}>
          <Text style={styles.footerText}>New to RememberMe?</Text>
          <AnimatedPressable onPress={() => navigation.navigate('SignUp')}>
            <Text style={styles.signup}>Create an account</Text>
          </AnimatedPressable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = {
  screen: {flex: 1, backgroundColor: Colors.canvas},
  content: {flexGrow: 1, justifyContent: 'center', paddingHorizontal: normalize(24), paddingVertical: normalize(38)},
  brandRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center'},
  brandMark: {width: normalize(25), height: normalize(25), borderRadius: normalize(9), alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.forest, marginRight: normalize(7)},
  brandCheck: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.mint, fontSize: normalize(14), lineHeight: normalize(18)},
  brandName: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: normalize(11)},
  intro: {alignItems: 'center', marginTop: normalize(25), marginBottom: normalize(16)},
  welcomeArt: {width: normalize(73), height: normalize(73), borderRadius: normalize(25), backgroundColor: Colors.mintSoft, alignItems: 'center', justifyContent: 'center', marginBottom: normalize(12), overflow: 'hidden'},
  welcomeGlyph: {fontSize: normalize(35), color: Colors.forestLight},
  artDotOne: {position: 'absolute', width: normalize(10), height: normalize(10), borderRadius: normalize(5), backgroundColor: Colors.gold, top: normalize(11), right: normalize(12)},
  artDotTwo: {position: 'absolute', width: normalize(6), height: normalize(6), borderRadius: normalize(3), backgroundColor: '#A2CBB7', left: normalize(12), bottom: normalize(12)},
  eyebrow: {fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(7), letterSpacing: 1.15},
  title: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: normalize(17), textAlign: 'center', marginTop: normalize(5)},
  subtitle: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(9), textAlign: 'center', marginTop: normalize(3)},
  formCard: {padding: normalize(16), backgroundColor: Colors.surface, borderRadius: normalize(20), borderWidth: 1, borderColor: Colors.border},
  fieldLabel: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(7), letterSpacing: 1, marginLeft: '7%', marginBottom: normalize(1)},
  passwordLabel: {marginTop: normalize(11)},
  forgotButton: {alignSelf: 'flex-end', paddingHorizontal: normalize(7), paddingVertical: normalize(7), marginTop: normalize(3)},
  forgotText: {fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(8)},
  button: {height: normalize(48), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.forest, borderRadius: normalize(14), marginTop: normalize(14), shadowColor: Colors.forest, shadowOpacity: 0.17, shadowRadius: 12, shadowOffset: {width: 0, height: 5}, elevation: 3},
  buttonLoading: {opacity: 0.65},
  buttonText: {fontFamily: Fonts.Poppins_Medium, color: Colors.white, fontSize: normalize(10)},
  buttonArrow: {fontFamily: Fonts.Poppins_Regular, color: Colors.mint, fontSize: normalize(16), marginLeft: normalize(8), marginTop: normalize(-2)},
  footer: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: normalize(19)},
  footerText: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(8), marginRight: normalize(5)},
  signup: {fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(8)},
};

export default SignIn;
