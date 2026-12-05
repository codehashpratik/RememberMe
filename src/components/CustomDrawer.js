import Motion from 'react-native-reanimated';
import {enter} from './motion';
import BrandWordmark from './BrandWordmark';
import React, {useCallback, useEffect, useState} from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  Share,
  Text,
  View,
} from 'react-native';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useDispatch} from 'react-redux';
import {Colors, Fonts} from '../themes/Themes';
import normalize from '../utils/normalize';
import AvatarPickerModal from './AvatarPickerModal';
import AnimatedPressable from './AnimatedPressable';
import ProfileAvatar from './ProfileAvatar';
import {UpdateProfileAvatar} from '../redux/reducer/ProfileReducer';
import {signOut} from '../redux/reducer/AuthReducer';
import {clearTaskList} from '../redux/reducer/TaskReducer';
import showMessage from '../utils/showMessage';
import {
  cancelAllTaskReminders,
  getExactReminderAccess,
  openAppNotificationSettings,
  openExactReminderSettings,
  requestTaskReminderPermission,
} from '../utils/TaskNotifications';

const CustomDrawer = props => {
  const {state, descriptors, navigation} = props;
  const [userName, setUserName] = useState('');
  const [avatarEmoji, setAvatarEmoji] = useState('');
  const [avatarModalVisible, setAvatarModalVisible] = useState(false);
  const dispatch = useDispatch();

  const fetchUserProfile = useCallback(async () => {
    const uid = auth().currentUser?.uid;
    if (!uid) return;
    try {
      const snapshot = await firestore().collection('users').doc(uid).get();
      if (snapshot.exists) {
        setUserName(snapshot.data()?.fullName || '');
        setAvatarEmoji(snapshot.data()?.avatarEmoji || '');
      }
    } catch (_error) {
      // The drawer remains usable if optional profile data is unavailable.
    }
  }, []);

  useEffect(() => {
    fetchUserProfile();
  }, [fetchUserProfile]);

  const handleShare = async () => {
    try {
      await Share.share({
        message: 'I use RememberMe to keep track of tasks and things I do not want to forget. Ask me for the APK if you want to try it.',
        title: 'RememberMe',
      });
    } catch (_error) {
      Alert.alert('Sharing unavailable', 'Please try sharing again.');
    }
  };

  const handleReminderSettings = async () => {
    const allowed = await requestTaskReminderPermission();
    if (!allowed) {
      Alert.alert(
        'Allow notifications',
        'Enable notifications in system settings to receive task reminders.',
        [
          {text: 'Later', style: 'cancel'},
          {text: 'Open settings', onPress: () => openAppNotificationSettings()},
        ],
      );
      return;
    }

    if (Platform.OS === 'android' && !(await getExactReminderAccess())) {
      Alert.alert(
        'Allow precise reminders',
        'Android can delay reminders unless exact alarms are allowed for RememberMe.',
        [
          {text: 'Later', style: 'cancel'},
          {text: 'Open settings', onPress: () => openExactReminderSettings()},
        ],
      );
    } else {
      showMessage('Task reminders are ready on this device.');
    }
  };

  const handleLogout = async () => {
    try {
      const uid = auth().currentUser?.uid;
      await cancelAllTaskReminders();
      if (uid) await AsyncStorage.removeItem(`REMEMBERME_TASKS_${uid}`);
      await AsyncStorage.removeItem('USER_TOKEN');
      await auth().signOut();
      dispatch(signOut());
      dispatch(clearTaskList());
    } catch (error) {
      Alert.alert('Could not log out', String(error?.message || error));
    }
  };

  const updateAvatar = async emoji => {
    const uid = auth().currentUser?.uid;
    if (!uid) return;
    try {
      await firestore().collection('users').doc(uid).set({avatarEmoji: emoji}, {merge: true});
      setAvatarEmoji(emoji);
      dispatch(UpdateProfileAvatar(true));
    } catch (error) {
      Alert.alert('Could not update avatar', String(error?.message || error));
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Motion.View entering={enter[0]} style={styles.profileHero}>
          <View style={styles.heroGlow} />
          <View style={styles.brandCenter}><BrandWordmark dark size={18} /></View>
          <AnimatedPressable
          onPress={() => {
            dispatch(UpdateProfileAvatar(false));
            setAvatarModalVisible(true);
          }}
          style={styles.profileButton}
        >
          <View style={styles.avatarRing}>
            <ProfileAvatar name={userName} avatarEmoji={avatarEmoji} size={64} />
          </View>
          <Text style={styles.profileName}>{userName || 'Your profile'}</Text>
          <Text style={styles.profileHint}>Tap to personalize your profile</Text>
          </AnimatedPressable>
        </Motion.View>

        <Text style={styles.sectionLabel}>YOUR SPACE</Text>
        {state.routes.map((route, index) => {
          const options = descriptors[route.key]?.options || {};
          const label =
            typeof options.drawerLabel === 'string'
              ? options.drawerLabel
              : options.title || route.name;
          const focused = state.index === index;
          const icon = index === 0 ? '⌂' : index === 1 ? '✦' : '✉';
          return (
            <Motion.View entering={enter[1]} key={route.key}>
            <AnimatedPressable
              onPress={() => navigation.navigate(route.name)}
              style={[styles.navRow, focused && styles.navRowActive]}
            >
              <Text style={[styles.navIcon, focused && styles.navIconActive]}>
                {icon}
              </Text>
              <Text style={[styles.navText, focused && styles.navTextActive]}>{label}</Text>
              {focused && <Text style={styles.navArrow}>›</Text>}
            </AnimatedPressable>
            </Motion.View>
          );
        })}

        <Text style={[styles.sectionLabel, styles.toolsLabel]}>TOOLS</Text>
        <DrawerAction icon="◷" label="Reminder settings" onPress={handleReminderSettings} />
        <DrawerAction icon="↗" label="Tell a friend" onPress={handleShare} />
        <View style={styles.drawerFooter}>
          <DrawerAction icon="↪" label="Log out" onPress={handleLogout} destructive />
          <Text style={styles.versionLabel}>A little more room for what matters.</Text>
        </View>
      </ScrollView>

      <AvatarPickerModal
        isVisible={avatarModalVisible}
        name={userName}
        currentAvatar={avatarEmoji}
        onClose={() => setAvatarModalVisible(false)}
        onAvatarSelect={updateAvatar}
      />

    </View>
  );
};

const DrawerAction = ({icon, label, onPress, destructive = false}) => (
  <AnimatedPressable style={styles.navRow} onPress={onPress}>
    <Text style={[styles.navIcon, destructive && styles.destructiveIcon]}>{icon}</Text>
    <Text style={[styles.navText, destructive && styles.destructiveText]}>{label}</Text>
    <Text style={styles.navArrow}>›</Text>
  </AnimatedPressable>
);

const styles = {
  brandCenter: {alignItems: 'center'},
  container: {flex: 1, backgroundColor: Colors.canvas},
  content: {paddingBottom: normalize(22)},
  profileHero: {margin: normalize(12), marginTop: normalize(15), minHeight: normalize(202), backgroundColor: Colors.forest, borderRadius: normalize(23), overflow: 'hidden', paddingTop: normalize(17)},
  heroGlow: {position: 'absolute', width: normalize(150), height: normalize(150), borderRadius: normalize(75), right: normalize(-50), top: normalize(-62), backgroundColor: 'rgba(255,255,255,0.06)'},
  profileButton: {alignItems: 'center', paddingTop: normalize(13), paddingBottom: normalize(16)},
  avatarRing: {borderRadius: normalize(40), padding: normalize(3), backgroundColor: 'rgba(255,255,255,0.14)'},
  profileName: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.white, fontSize: normalize(12), marginTop: normalize(7)},
  profileHint: {fontFamily: Fonts.Poppins_Regular, color: 'rgba(255,255,255,0.62)', fontSize: normalize(7), marginTop: normalize(2)},
  smallText: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(8), marginTop: normalize(4)},
  sectionLabel: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(7), letterSpacing: 1.2, marginLeft: normalize(22), marginTop: normalize(7), marginBottom: normalize(4)},
  toolsLabel: {marginTop: normalize(19)},
  navRow: {minHeight: normalize(42), width: '90%', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', borderRadius: normalize(13), paddingHorizontal: normalize(12), marginTop: normalize(3)},
  navRowActive: {backgroundColor: Colors.forest},
  navIcon: {width: normalize(27), fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(15)},
  navIconActive: {color: Colors.mint},
  navText: {flex: 1, fontFamily: Fonts.Poppins_Medium, color: Colors.ink, fontSize: normalize(9)},
  navTextActive: {color: Colors.white},
  navArrow: {fontFamily: Fonts.Poppins_Regular, color: '#A0AAA4', fontSize: normalize(15)},
  destructiveIcon: {color: Colors.rose},
  destructiveText: {color: Colors.rose},
  drawerFooter: {marginTop: normalize(13), paddingTop: normalize(9), borderTopWidth: 1, borderTopColor: Colors.border},
  versionLabel: {fontFamily: Fonts.Poppins_Regular, color: '#A1AAA4', fontSize: normalize(7), textAlign: 'center', marginTop: normalize(13)},
  backupOverlay: {flex: 1, justifyContent: 'center', backgroundColor: 'rgba(17,36,31,0.5)', padding: normalize(18)},
  backupCard: {backgroundColor: Colors.canvas, borderRadius: normalize(20), padding: normalize(17)},
  backupTitle: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: normalize(15)},
  backupInput: {height: normalize(220), backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: normalize(12), padding: normalize(10), marginTop: normalize(12), color: Colors.ink, fontFamily: Fonts.Poppins_Regular, fontSize: normalize(9)},
  primaryButton: {backgroundColor: Colors.forest, padding: normalize(11), borderRadius: normalize(11), alignItems: 'center', marginTop: normalize(12)},
  primaryButtonText: {color: Colors.white, fontFamily: Fonts.Poppins_Medium, fontSize: normalize(9)},
  cancelButton: {alignItems: 'center', padding: normalize(9)},
};

export default CustomDrawer;
