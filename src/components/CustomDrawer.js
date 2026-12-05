import React, {useCallback, useEffect, useState} from 'react';
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  Share,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {FadeInDown} from 'react-native-reanimated';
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
import {clearTaskList, getTaskList} from '../redux/reducer/TaskReducer';
import showMessage from '../utils/showMessage';
import {
  cancelAllTaskReminders,
  getExactReminderAccess,
  openAppNotificationSettings,
  openExactReminderSettings,
  requestTaskReminderPermission,
  syncTaskReminders,
} from '../utils/TaskNotifications';
import {toDate} from '../utils/taskHelpers';

const CustomDrawer = props => {
  const {state, descriptors, navigation} = props;
  const [userName, setUserName] = useState('');
  const [avatarEmoji, setAvatarEmoji] = useState('');
  const [avatarModalVisible, setAvatarModalVisible] = useState(false);
  const [backupModalVisible, setBackupModalVisible] = useState(false);
  const [backupText, setBackupText] = useState('');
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

  const handleExport = async () => {
    const uid = auth().currentUser?.uid;
    if (!uid) return;
    try {
      const snapshot = await firestore()
        .collection('users')
        .doc(uid)
        .collection('tasks')
        .get();
      const tasks = snapshot.docs.map(document => {
        const task = document.data();
        return {
          ...task,
          id: document.id,
          dateTime: toDate(task.dateTime)?.toISOString() || null,
          createdAt: toDate(task.createdAt)?.toISOString() || null,
          completedAt: toDate(task.completedAt)?.toISOString() || null,
        };
      });
      const backup = JSON.stringify(
        {format: 'rememberme-backup-v1', exportedAt: new Date().toISOString(), tasks},
        null,
        2,
      );
      await Share.share({message: backup, title: 'RememberMe task backup'});
    } catch (error) {
      Alert.alert('Backup failed', String(error?.message || error));
    }
  };

  const handleImport = async () => {
    const currentUser = auth().currentUser;
    if (!currentUser) return;

    try {
      const parsed = JSON.parse(backupText.trim());
      const importedTasks = Array.isArray(parsed) ? parsed : parsed.tasks;
      if (!Array.isArray(importedTasks)) {
        throw new Error('This backup does not contain a task list.');
      }

      const tasksCollection = firestore()
        .collection('users')
        .doc(currentUser.uid)
        .collection('tasks');
      for (let offset = 0; offset < importedTasks.length; offset += 450) {
        const batch = firestore().batch();
        importedTasks.slice(offset, offset + 450).forEach(task => {
          if (!task?.taskTitle || !toDate(task.dateTime)) return;
          const taskRef = task.id ? tasksCollection.doc(task.id) : tasksCollection.doc();
          const restored = {...task};
          delete restored.id;
          delete restored.createdAt;
          delete restored.completedAt;
          batch.set(
            taskRef,
            {
              ...restored,
              dateTime: toDate(task.dateTime),
              createdAt: firestore.FieldValue.serverTimestamp(),
              ...(task.completedAt
                ? {completedAt: toDate(task.completedAt)}
                : {}),
            },
            {merge: true},
          );
        });
        await batch.commit();
      }

      const tasks = await dispatch(getTaskList()).unwrap();
      await syncTaskReminders(tasks);
      setBackupText('');
      setBackupModalVisible(false);
      showMessage(`Restored ${importedTasks.length} task(s).`);
      // Local notifications are recreated for the restored upcoming tasks by Home.
      return tasks;
    } catch (error) {
      Alert.alert('Could not restore backup', String(error?.message || error));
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
        <Animated.View entering={FadeInDown.duration(420)} style={styles.profileHero}>
          <View style={styles.heroGlow} />
          <Text style={styles.brandEyebrow}>REMEMBERME</Text>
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
        </Animated.View>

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
            <Animated.View key={route.key} entering={FadeInDown.delay(60 + index * 45).duration(300)}>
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
            </Animated.View>
          );
        })}

        <Text style={[styles.sectionLabel, styles.toolsLabel]}>TOOLS & BACKUP</Text>
        <DrawerAction icon="◷" label="Reminder settings" onPress={handleReminderSettings} />
        <DrawerAction icon="↥" label="Export task backup" onPress={handleExport} />
        <DrawerAction
          icon="↧"
          label="Restore task backup"
          onPress={() => setBackupModalVisible(true)}
        />
        <DrawerAction icon="↗" label="Tell a friend" onPress={handleShare} />
        <View style={styles.drawerFooter}>
          <DrawerAction icon="↪" label="Log out" onPress={handleLogout} destructive />
          <Text style={styles.versionLabel}>A little more room for what matters.</Text>
        </View>
      </ScrollView>

      <AvatarPickerModal
        isVisible={avatarModalVisible}
        currentAvatar={avatarEmoji}
        onClose={() => setAvatarModalVisible(false)}
        onAvatarSelect={updateAvatar}
      />

      <Modal
        visible={backupModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setBackupModalVisible(false)}
      >
        <View style={styles.backupOverlay}>
          <View style={styles.backupCard}>
            <Text style={styles.backupTitle}>Restore tasks</Text>
            <Text style={styles.smallText}>
              Paste the JSON text from an exported RememberMe backup. Matching task IDs are updated.
            </Text>
            <TextInput
              value={backupText}
              onChangeText={setBackupText}
              multiline
              textAlignVertical="top"
              placeholder="Paste backup JSON here"
              placeholderTextColor="#7B8794"
              style={styles.backupInput}
            />
            <AnimatedPressable style={styles.primaryButton} onPress={handleImport}>
              <Text style={styles.primaryButtonText}>Restore backup</Text>
            </AnimatedPressable>
            <AnimatedPressable
              style={styles.cancelButton}
              onPress={() => setBackupModalVisible(false)}
            >
              <Text style={styles.smallText}>Cancel</Text>
            </AnimatedPressable>
          </View>
        </View>
      </Modal>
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
  container: {flex: 1, backgroundColor: Colors.canvas},
  content: {paddingBottom: normalize(22)},
  profileHero: {margin: normalize(12), marginTop: normalize(15), minHeight: normalize(202), backgroundColor: Colors.forest, borderRadius: normalize(23), overflow: 'hidden', paddingTop: normalize(17)},
  heroGlow: {position: 'absolute', width: normalize(150), height: normalize(150), borderRadius: normalize(75), right: normalize(-50), top: normalize(-62), backgroundColor: 'rgba(255,255,255,0.06)'},
  brandEyebrow: {fontFamily: Fonts.Poppins_Medium, color: Colors.mint, fontSize: normalize(7), letterSpacing: 1.5, textAlign: 'center'},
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
