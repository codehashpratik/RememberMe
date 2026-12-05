import React, {useState} from 'react';
import {Text, StyleSheet} from 'react-native';
import auth from '@react-native-firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useDispatch} from 'react-redux';
import AnimatedPressable from './AnimatedPressable';
import {signInSuccess} from '../redux/reducer/AuthReducer';
import {Colors, Fonts} from '../themes/Themes';
import showMessage from '../utils/showMessage';

export default function GuestButton() {
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);
  async function enter() {
    setBusy(true);
    try {
      const existing = auth().currentUser;
      const guest = existing?.isAnonymous ? existing : (await auth().signInAnonymously()).user;
      await AsyncStorage.setItem('USER_TOKEN', guest.uid);
      dispatch(signInSuccess(guest.uid));
    } catch (error) {
      showMessage(error.code === 'auth/operation-not-allowed'
        ? 'Guest access is not enabled yet. Please sign in.'
        : 'Could not start guest mode. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <AnimatedPressable accessibilityRole="button" disabled={busy} onPress={enter} style={styles.button}>
      <Text style={styles.text}>{busy ? 'Opening guest session…' : 'Continue as guest'}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {minHeight: 44, alignItems: 'center', justifyContent: 'center'},
  text: {fontFamily: Fonts.Poppins_Medium, color: Colors.forest, fontSize: 14},
});
