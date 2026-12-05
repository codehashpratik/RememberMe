import React, {useRef, useState} from 'react';
import {Animated as NativeAnimated, KeyboardAvoidingView, Platform, ScrollView, StatusBar, Text, View} from 'react-native';
import Reanimated, {FadeInDown, FadeInUp} from 'react-native-reanimated';
import auth from '@react-native-firebase/auth';
import {Colors, Fonts} from '../../themes/Themes';
import normalize from '../../utils/normalize';
import TextInput1 from '../../components/TextInput1';
import AnimatedPressable from '../../components/AnimatedPressable';
import showMessage from '../../utils/showMessage';

const SignUp = ({navigation}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const emailRef = useRef();
  const passRef = useRef();
  const confirmPassRef = useRef();
  const scrollRef = useRef();
  const fieldPositions = useRef({});
  const shakeName = useRef(new NativeAnimated.Value(0)).current;
  const shakeEmail = useRef(new NativeAnimated.Value(0)).current;
  const shakePass = useRef(new NativeAnimated.Value(0)).current;
  const shakeConfirm = useRef(new NativeAnimated.Value(0)).current;

  const validateEmail = value => /\S+@\S+\.\S+/.test(value);
  const validatePassword = value => /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/.test(value);
  const triggerShake = anim => {
    NativeAnimated.sequence([
      NativeAnimated.timing(anim, {toValue: 8, duration: 45, useNativeDriver: true}),
      NativeAnimated.timing(anim, {toValue: -8, duration: 45, useNativeDriver: true}),
      NativeAnimated.timing(anim, {toValue: 6, duration: 45, useNativeDriver: true}),
      NativeAnimated.timing(anim, {toValue: 0, duration: 55, useNativeDriver: true}),
    ]).start();
  };
  const scrollToField = field => {
    const y = fieldPositions.current[field];
    if (y !== undefined && scrollRef.current) {
      setTimeout(() => scrollRef.current?.scrollTo({y: Math.max(y - 70, 0), animated: true}), 120);
    }
  };

  const validation = async () => {
    const nextErrors = {};
    if (!name.trim()) {nextErrors.name = true; triggerShake(shakeName); scrollToField('name');}
    if (!validateEmail(email.trim())) {nextErrors.email = true; triggerShake(shakeEmail); if (!nextErrors.name) scrollToField('email');}
    if (!validatePassword(pass)) {nextErrors.pass = true; triggerShake(shakePass); if (!nextErrors.name && !nextErrors.email) scrollToField('pass');}
    if (!confirmPass || pass !== confirmPass) {nextErrors.confirm = true; triggerShake(shakeConfirm); if (!nextErrors.name && !nextErrors.email && !nextErrors.pass) scrollToField('confirm');}
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      await auth().createUserWithEmailAndPassword(email.trim(), pass);
      showMessage('Account created. You can sign in now.');
      navigation.navigate('SignIn');
    } catch (error) {
      showMessage(error?.code === 'auth/email-already-in-use'
        ? 'An account already exists for this email.'
        : 'Could not create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const field = (key, shake, inputProps) => (
    <NativeAnimated.View
      onLayout={event => {fieldPositions.current[key] = event.nativeEvent.layout.y;}}
      style={[styles.animatedField, {transform: [{translateX: shake}]}]}
    >
      <TextInput1 {...inputProps} error={errors[key]} errorText={fieldErrorText[key]} />
    </NativeAnimated.View>
  );

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar translucent backgroundColor="transparent" barStyle="dark-content" />
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Reanimated.View entering={FadeInDown.duration(400)} style={styles.brandRow}>
          <View style={styles.brandMark}><Text style={styles.brandCheck}>✓</Text></View>
          <Text style={styles.brandName}>RememberMe</Text>
        </Reanimated.View>

        <Reanimated.View entering={FadeInUp.delay(70).duration(430)} style={styles.intro}>
          <View style={styles.welcomeArt}><Text style={styles.welcomeGlyph}>✦</Text><View style={styles.artDot} /></View>
          <Text style={styles.eyebrow}>START WITH A FRESH PAGE</Text>
          <Text style={styles.title}>Make room for what matters.</Text>
          <Text style={styles.subtitle}>Your own calm, simple place to keep track of the day.</Text>
        </Reanimated.View>

        <Reanimated.View entering={FadeInDown.delay(150).springify().damping(18)} style={styles.formCard}>
          <Text style={styles.fieldLabel}>YOUR NAME</Text>
          <View style={styles.inputWrapper}>
            {field('name', shakeName, {placeholder: 'Full name', value: name, onChangeText: setName, returnKeyType: 'next', onSubmitEditing: () => emailRef.current?.focus()})}
            <Text style={styles.fieldLabel}>EMAIL ADDRESS</Text>
            {field('email', shakeEmail, {placeholder: 'you@example.com', value: email, refer: emailRef, keyboardType: 'email-address', onChangeText: setEmail, returnKeyType: 'next', onSubmitEditing: () => passRef.current?.focus()})}
            <Text style={styles.fieldLabel}>PASSWORD</Text>
            {field('pass', shakePass, {secureTextEntry: true, placeholder: 'At least 8 characters', value: pass, refer: passRef, onChangeText: setPass, returnKeyType: 'next', onSubmitEditing: () => confirmPassRef.current?.focus()})}
            <Text style={styles.fieldLabel}>CONFIRM PASSWORD</Text>
            {field('confirm', shakeConfirm, {secureTextEntry: true, placeholder: 'Enter it once more', value: confirmPass, refer: confirmPassRef, onChangeText: setConfirmPass, returnKeyType: 'done', onSubmitEditing: validation})}
          </View>
          <Text style={styles.passwordHint}>Use 8+ characters with at least one letter and one number.</Text>
        </Reanimated.View>

        <AnimatedPressable disabled={loading} onPress={validation} style={[styles.button, loading && styles.buttonLoading]}>
          <Text style={styles.buttonText}>{loading ? 'Creating account…' : 'Create account'}</Text>
          {!loading && <Text style={styles.buttonArrow}>→</Text>}
        </AnimatedPressable>

        <Reanimated.View entering={FadeInUp.delay(240).duration(360)} style={styles.footer}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <AnimatedPressable onPress={() => navigation.navigate('SignIn')}><Text style={styles.link}>Sign in</Text></AnimatedPressable>
        </Reanimated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const fieldErrorText = {
  name: 'Name is required',
  email: 'Enter a valid email address',
  pass: 'Use 8+ characters, one letter and one number',
  confirm: 'Passwords do not match',
};

const styles = {
  screen: {flex: 1, backgroundColor: Colors.canvas},
  content: {flexGrow: 1, justifyContent: 'center', paddingHorizontal: normalize(22), paddingVertical: normalize(34)},
  brandRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center'},
  brandMark: {width: normalize(24), height: normalize(24), borderRadius: normalize(8), alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.forest, marginRight: normalize(7)},
  brandCheck: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.mint, fontSize: normalize(13), lineHeight: normalize(17)},
  brandName: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: normalize(10)},
  intro: {alignItems: 'center', marginTop: normalize(19), marginBottom: normalize(12)},
  welcomeArt: {width: normalize(58), height: normalize(58), borderRadius: normalize(20), backgroundColor: Colors.mintSoft, alignItems: 'center', justifyContent: 'center', marginBottom: normalize(9), overflow: 'hidden'},
  welcomeGlyph: {fontSize: normalize(29), color: Colors.forestLight},
  artDot: {position: 'absolute', width: normalize(8), height: normalize(8), borderRadius: normalize(4), backgroundColor: Colors.gold, top: normalize(9), right: normalize(10)},
  eyebrow: {fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(6.5), letterSpacing: 1},
  title: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: normalize(17), textAlign: 'center', marginTop: normalize(4)},
  subtitle: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(8), textAlign: 'center', marginTop: normalize(2)},
  formCard: {padding: normalize(13), backgroundColor: Colors.surface, borderRadius: normalize(18), borderWidth: 1, borderColor: Colors.border},
  inputWrapper: {width: '100%', alignSelf: 'center', marginTop: normalize(3)},
  animatedField: {width: '100%', marginBottom: normalize(5)},
  fieldLabel: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(6.5), letterSpacing: 0.9, marginLeft: '7%', marginTop: normalize(4), marginBottom: normalize(1)},
  passwordHint: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(7), textAlign: 'center', marginTop: normalize(3)},
  button: {height: normalize(45), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.forest, borderRadius: normalize(13), marginTop: normalize(12), shadowColor: Colors.forest, shadowOpacity: 0.15, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3},
  buttonLoading: {opacity: 0.65},
  buttonText: {fontFamily: Fonts.Poppins_Medium, fontSize: normalize(9), color: Colors.white},
  buttonArrow: {fontFamily: Fonts.Poppins_Regular, color: Colors.mint, fontSize: normalize(15), marginLeft: normalize(7)},
  footer: {flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: normalize(15)},
  footerText: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(7), marginRight: normalize(5)},
  link: {fontFamily: Fonts.Poppins_Medium, fontSize: normalize(7), color: Colors.forestLight},
};

export default SignUp;
