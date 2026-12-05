import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  FlatList,
  RefreshControl,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Animated, {
  FadeInDown,
  FadeOutUp,
  Layout,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {useIsFocused} from '@react-navigation/native';
import {useDispatch, useSelector} from 'react-redux';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, {EventType} from 'react-native-notify-kit';
import {Colors, Fonts} from '../../themes/Themes';
import normalize from '../../utils/normalize';
import AnimatedPressable from '../../components/AnimatedPressable';
import ModalTask from '../../components/ModalTask';
import ProfileAvatar from '../../components/ProfileAvatar';
import {
  getTaskList,
  removeTask,
  selectTaskList,
  setTaskList,
  upsertTask,
} from '../../redux/reducer/TaskReducer';
import {SelectAvatar} from '../../redux/reducer/ProfileReducer';
import {
  cancelTaskReminder,
  scheduleTaskReminder,
  syncTaskReminders,
} from '../../utils/TaskNotifications';
import {
  formatTaskDateTime,
  getNextOccurrence,
  isSameLocalDay,
  startOfLocalDay,
  toDate,
} from '../../utils/taskHelpers';

const SECTIONS = ['Today', 'Upcoming', 'Overdue', 'Done', 'All'];
const PRIORITIES = ['High', 'Medium', 'Low'];
const CATEGORIES = ['Personal', 'Work', 'Health', 'Errands'];

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const Home = props => {
  const [isVisible, setIsVisible] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [selectedSection, setSelectedSection] = useState('Today');
  const [selectedPriority, setSelectedPriority] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [userName, setUserName] = useState('');
  const [avatarEmoji, setAvatarEmoji] = useState('');
  const dispatch = useDispatch();
  const isFocused = useIsFocused();
  const hasFetched = useRef(false);
  const cacheLoaded = useRef(false);
  const hasCachedTasks = useRef(false);
  const [pendingReminderTaskId, setPendingReminderTaskId] = useState(null);
  const tasklist = useSelector(selectTaskList);
  const avatarUpdated = useSelector(SelectAvatar);
  const firstName = userName.trim().split(/\s+/)[0] || 'there';
  const todayTasks = useMemo(
    () => tasklist.filter(task => isSameLocalDay(task.dateTime, new Date())),
    [tasklist],
  );
  const completedToday = todayTasks.filter(task => task.status === 'completed').length;
  const todayProgress = todayTasks.length ? completedToday / todayTasks.length : 0;
  const dateLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const fetchTasks = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const uid = auth().currentUser?.uid;
      if (uid && !cacheLoaded.current) {
        try {
          const cached = await AsyncStorage.getItem(`REMEMBERME_TASKS_${uid}`);
          if (cached) {
            const cachedTasks = JSON.parse(cached);
            if (Array.isArray(cachedTasks)) {
              hasCachedTasks.current = true;
              dispatch(setTaskList(cachedTasks));
            }
          }
        } catch (_cacheError) {
          // A damaged local cache should not prevent Firestore from loading tasks.
        }
        cacheLoaded.current = true;
      }

      const tasks = await dispatch(getTaskList()).unwrap();
      hasCachedTasks.current = true;
      await syncTaskReminders(tasks);
    } catch (error) {
      if (hasCachedTasks.current) {
        // Firestore's local cache and this app cache keep saved tasks available offline.
      } else {
        Alert.alert('Could not load tasks', String(error || 'Check your connection and try again.'));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dispatch]);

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
      // Task access does not depend on optional profile details.
    }
  }, []);

  useEffect(() => {
    if (isFocused && !hasFetched.current) {
      hasFetched.current = true;
      fetchTasks();
    }
  }, [fetchTasks, isFocused]);

  useEffect(() => {
    fetchUserProfile();
  }, [avatarUpdated, fetchUserProfile]);

  useEffect(() => {
    const uid = auth().currentUser?.uid;
    if (!uid || !cacheLoaded.current) return;

    const cachedTasks = tasklist.map(task => ({
      ...task,
      dateTime: toDate(task.dateTime)?.toISOString() || null,
      createdAt: toDate(task.createdAt)?.toISOString() || null,
      completedAt: toDate(task.completedAt)?.toISOString() || null,
    }));
    AsyncStorage.setItem(`REMEMBERME_TASKS_${uid}`, JSON.stringify(cachedTasks)).catch(() => {});
  }, [tasklist]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') syncTaskReminders(tasklist).catch(() => {});
    });
    return () => subscription.remove();
  }, [tasklist]);

  const handleMarkComplete = useCallback(async task => {
    const currentUser = auth().currentUser;
    if (!currentUser || !task.id) return;

    const completedAt = new Date();
    const updatedTask = {...task, status: 'completed', completedAt};
    try {
      await firestore()
        .collection('users')
        .doc(currentUser.uid)
        .collection('tasks')
        .doc(task.id)
        .update({
          status: 'completed',
          completedAt: firestore.FieldValue.serverTimestamp(),
        });
      dispatch(upsertTask(updatedTask));
      await cancelTaskReminder(task.id);

      const nextDate = getNextOccurrence(task.dateTime, task.repeatRule);
      if (nextDate) {
        const nextTask = {
          ...task,
          status: 'pending',
          dateTime: nextDate,
          subtasks: (task.subtasks || []).map(step => ({...step, done: false})),
          createdAt: new Date(),
        };
        delete nextTask.id;
        delete nextTask.completedAt;

        const nextTaskRef = firestore()
          .collection('users')
          .doc(currentUser.uid)
          .collection('tasks')
          .doc();
        await nextTaskRef.set({
          ...nextTask,
          createdAt: firestore.FieldValue.serverTimestamp(),
        });
        const savedNextTask = {...nextTask, id: nextTaskRef.id};
        dispatch(upsertTask(savedNextTask));
        await scheduleTaskReminder(savedNextTask);
      }
    } catch (error) {
      Alert.alert('Could not update task', String(error?.message || error));
      fetchTasks();
    }
  }, [dispatch, fetchTasks]);

  const handleToggleSubtask = useCallback(async (task, stepId) => {
    const currentUser = auth().currentUser;
    if (!currentUser || !task.id) return;

    const subtasks = (task.subtasks || []).map(step =>
      step.id === stepId ? {...step, done: !step.done} : step,
    );
    try {
      await firestore()
        .collection('users')
        .doc(currentUser.uid)
        .collection('tasks')
        .doc(task.id)
        .update({subtasks});
      dispatch(upsertTask({...task, subtasks}));
    } catch (error) {
      Alert.alert('Could not update checklist', String(error?.message || error));
    }
  }, [dispatch]);

  const handleSnooze = useCallback(async task => {
    const currentUser = auth().currentUser;
    if (!currentUser || !task.id) return;

    const dateTime = new Date(Date.now() + 10 * 60 * 1000);
    const snoozedTask = {...task, dateTime, reminderEnabled: true};
    try {
      await firestore()
        .collection('users')
        .doc(currentUser.uid)
        .collection('tasks')
        .doc(task.id)
        .update({dateTime, reminderEnabled: true});
      dispatch(upsertTask(snoozedTask));
      const reminder = await scheduleTaskReminder(snoozedTask);
      if (!reminder.scheduled) {
        Alert.alert('Reminder unavailable', 'Enable notifications to snooze this task.');
      }
    } catch (error) {
      Alert.alert('Could not snooze task', String(error?.message || error));
    }
  }, [dispatch]);

  const visibleTasks = useMemo(() => {
    const now = new Date();
    const today = startOfLocalDay(now);
    const tasks = tasklist.filter(task => {
      const done = task.status === 'completed';
      const due = toDate(task.dateTime);
      if (selectedSection === 'Done' && !done) return false;
      if (selectedSection !== 'Done' && done && selectedSection !== 'All') return false;
      if (selectedSection === 'Today' && !isSameLocalDay(due, today)) return false;
      if (selectedSection === 'Upcoming' && (!due || due <= now || isSameLocalDay(due, today))) return false;
      if (selectedSection === 'Overdue' && (!due || due >= today || done)) return false;
      if (selectedPriority && task.priority !== selectedPriority) return false;
      if (selectedCategory && task.category !== selectedCategory) return false;

      const query = searchText.trim().toLowerCase();
      if (query) {
        const searchable = [
          task.taskTitle,
          task.taskInfo,
          task.whyItMatters,
          task.completionNote,
          task.category,
          ...(task.subtasks || []).map(step => step.title),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!searchable.includes(query)) return false;
      }
      return true;
    });

    return tasks.sort((first, second) => {
      if (first.status === 'completed' && second.status !== 'completed') return 1;
      if (second.status === 'completed' && first.status !== 'completed') return -1;
      const firstDate = toDate(first.dateTime)?.getTime() || 0;
      const secondDate = toDate(second.dateTime)?.getTime() || 0;
      return first.status === 'completed'
        ? secondDate - firstDate
        : firstDate - secondDate;
    });
  }, [searchText, selectedCategory, selectedPriority, selectedSection, tasklist]);

  const handleEditTask = useCallback(task => {
    setSelectedTask(task);
    setIsVisible(true);
  }, []);

  useEffect(() => {
    const unsubscribe = notifee.onForegroundEvent(({type, detail}) => {
      if (type !== EventType.PRESS) return;
      const taskId = detail.notification?.data?.taskId;
      const task = tasklist.find(item => item.id === taskId);
      if (task) handleEditTask(task);
    });

    return unsubscribe;
  }, [handleEditTask, tasklist]);

  useEffect(() => {
    notifee
      .getInitialNotification()
      .then(initial => setPendingReminderTaskId(initial?.notification?.data?.taskId || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!pendingReminderTaskId) return;
    const task = tasklist.find(item => item.id === pendingReminderTaskId);
    if (task) {
      handleEditTask(task);
      setPendingReminderTaskId(null);
    }
  }, [handleEditTask, pendingReminderTaskId, tasklist]);

  const renderTask = ({item, index}) => {
    const due = toDate(item.dateTime);
    const isLate = item.status !== 'completed' && due && due < new Date();
    const checklist = item.subtasks || [];
    const doneSteps = checklist.filter(step => step.done).length;
    const priorityStyle =
      item.priority === 'High'
        ? styles.highPriorityBadge
        : item.priority === 'Low'
          ? styles.lowPriorityBadge
          : styles.mediumPriorityBadge;

    return (
      <Animated.View
        entering={FadeInDown.delay(Math.min(index * 45, 270)).springify().damping(18)}
        exiting={FadeOutUp.duration(180)}
        layout={Layout.springify().damping(18)}
        style={[styles.taskCard, item.status === 'completed' && styles.completedCard]}
      >
        <View style={styles.taskMetaRow}>
          <Text style={[styles.priorityBadge, priorityStyle]}>
            {(item.priority || 'Medium').toUpperCase()}
          </Text>
          {!!item.category && <Text style={styles.categoryTag}>{item.category}</Text>}
          {isLate && <Text style={styles.overdueBadge}>OVERDUE</Text>}
        </View>
        <Text style={[styles.taskTitle, item.status === 'completed' && styles.completedTitle]}>
          {item.taskTitle || 'Untitled task'}
        </Text>
        {!!item.taskInfo && <Text style={styles.description} numberOfLines={2}>{item.taskInfo}</Text>}
        <View style={styles.dueRow}>
          <Text style={[styles.dueIcon, isLate && styles.lateText]}>
            {item.status === 'completed' ? '✓' : '◷'}
          </Text>
          <Text style={[styles.dueDate, isLate && styles.lateText]}>
            {item.status === 'completed' ? 'Completed · ' : ''}{formatTaskDateTime(item.dateTime)}
          </Text>
          {item.repeatRule && item.repeatRule !== 'none' && (
            <Text style={styles.repeatLabel}>↻ {item.repeatRule}</Text>
          )}
        </View>
        {!!item.whyItMatters && (
          <View style={styles.memoryNoteWrap}>
            <Text style={styles.memoryGlyph}>✦</Text>
            <Text style={styles.memoryNote}>Remember why · {item.whyItMatters}</Text>
          </View>
        )}
        {!!checklist.length && (
          <View style={styles.checklist}>
            <View style={styles.checklistHeader}>
              <Text style={styles.checklistTitle}>CHECKLIST</Text>
              <Text style={styles.checklistCount}>{doneSteps}/{checklist.length}</Text>
            </View>
            <View style={styles.checklistTrack}>
              <View
                style={[
                  styles.checklistFill,
                  {width: `${(doneSteps / checklist.length) * 100}%`},
                ]}
              />
            </View>
            {checklist.slice(0, 3).map(step => (
              <AnimatedPressable
                key={step.id}
                style={styles.stepRow}
                disabled={item.status === 'completed'}
                onPress={() => handleToggleSubtask(item, step.id)}
              >
                <View style={[styles.stepCheck, step.done && styles.stepCheckDone]}>
                  {step.done && <Text style={styles.stepCheckGlyph}>✓</Text>}
                </View>
                <Text style={[styles.stepText, step.done && styles.stepDone]}>
                  {step.title}
                </Text>
              </AnimatedPressable>
            ))}
            {checklist.length > 3 && (
              <Text style={styles.moreSteps}>+{checklist.length - 3} more steps</Text>
            )}
          </View>
        )}
        {!!item.completionNote && item.status === 'completed' && (
          <View style={styles.memoryNoteWrap}>
            <Text style={styles.memoryGlyph}>✦</Text>
            <Text style={styles.memoryNote}>Outcome · {item.completionNote}</Text>
          </View>
        )}
        <View style={styles.actionRow}>
          <AnimatedPressable
            style={styles.editButton}
            onPress={() => handleEditTask(item)}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${item.taskTitle}`}
          >
            <Text style={styles.editActionText}>Details</Text>
            <Text style={styles.actionArrow}>↗</Text>
          </AnimatedPressable>
          {item.status !== 'completed' && item.reminderEnabled !== false && (
            <AnimatedPressable
              style={styles.snoozeButton}
              onPress={() => handleSnooze(item)}
            >
              <Text style={styles.snoozeGlyph}>↻</Text>
              <Text style={styles.snoozeText}>10m</Text>
            </AnimatedPressable>
          )}
          {item.status !== 'completed' && (
            <AnimatedPressable
              style={styles.completeButton}
              onPress={() => handleMarkComplete(item)}
              accessibilityRole="button"
              accessibilityLabel={`Complete ${item.taskTitle}`}
            >
              <Text style={styles.completeGlyph}>✓</Text>
              <Text style={styles.completeText}>Complete</Text>
            </AnimatedPressable>
          )}
        </View>
      </Animated.View>
    );
  };

  const header = (
    <View style={styles.headerContainer}>
      <Animated.View entering={FadeInDown.duration(460)} style={styles.topBar}>
        <View style={styles.greetingBlock}>
          <Text style={styles.dateEyebrow}>{dateLabel.toUpperCase()}</Text>
          <Text style={styles.greeting}>{getGreeting()},</Text>
          <Text style={styles.firstName}>{firstName}.</Text>
        </View>
        <AnimatedPressable
          onPress={() => props.navigation.openDrawer()}
          style={styles.avatarButton}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
        >
          <ProfileAvatar name={userName} avatarEmoji={avatarEmoji} size={48} />
        </AnimatedPressable>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(90).springify().damping(17)}
        style={styles.focusCard}
      >
        <View style={styles.focusOrb} />
        <View style={styles.focusTopRow}>
          <View style={styles.focusLabelWrap}>
            <View style={styles.focusDot} />
            <Text style={styles.focusLabel}>DAILY FOCUS</Text>
          </View>
          <Text style={styles.focusPercent}>{Math.round(todayProgress * 100)}%</Text>
        </View>
        <Text style={styles.focusTitle}>Make today count.</Text>
        <Text style={styles.focusSubtitle}>
          {todayTasks.length
            ? `${completedToday} of ${todayTasks.length} tasks complete`
            : 'A little progress goes a long way.'}
        </Text>
        <AnimatedProgressBar progress={todayProgress} />
        <View style={styles.focusFooter}>
          <View>
            <Text style={styles.focusMetricLabel}>ON YOUR LIST</Text>
            <Text style={styles.focusMetric}>{todayTasks.length} tasks</Text>
          </View>
          <View style={styles.focusDivider} />
          <View>
            <Text style={styles.focusMetricLabel}>STILL TO GO</Text>
            <Text style={styles.focusMetric}>{Math.max(todayTasks.length - completedToday, 0)} tasks</Text>
          </View>
          <Text style={styles.focusSpark}>✦</Text>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(160).duration(400)} style={styles.sectionHeadingRow}>
        <View>
          <Text style={styles.sectionEyebrow}>YOUR SPACE</Text>
          <Text style={styles.heading}>{selectedSection === 'Today' ? 'Your tasks' : selectedSection}</Text>
        </View>
        <View style={styles.taskCountPill}>
          <Text style={styles.taskCount}>{visibleTasks.length}</Text>
          <Text style={styles.taskCountLabel}>shown</Text>
        </View>
      </Animated.View>

      <View style={styles.searchWrap}>
        <Text style={styles.searchGlyph}>⌕</Text>
        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Search your tasks"
          placeholderTextColor={Colors.muted}
          style={styles.searchInput}
          returnKeyType="search"
        />
        {!!searchText && (
          <AnimatedPressable onPress={() => setSearchText('')} style={styles.clearSearch}>
            <Text style={styles.clearSearchText}>×</Text>
          </AnimatedPressable>
        )}
      </View>

      <View style={styles.sectionScrollWrap}>
        {SECTIONS.map((section, index) => (
          <Animated.View key={section} entering={FadeInDown.delay(190 + index * 35)}>
            <AnimatedPressable
              onPress={() => setSelectedSection(section)}
              style={[styles.sectionChip, selectedSection === section && styles.activeChip]}
            >
              <Text style={[styles.chipText, selectedSection === section && styles.activeChipText]}>
                {section}
              </Text>
            </AnimatedPressable>
          </Animated.View>
        ))}
      </View>
      <View style={styles.filterScrollWrap}>
        {PRIORITIES.map(priority => (
          <AnimatedPressable
            key={priority}
            onPress={() => setSelectedPriority(selectedPriority === priority ? null : priority)}
            style={[styles.priorityChip, selectedPriority === priority && styles.activePriorityChip]}
          >
            <Text style={[styles.chipText, selectedPriority === priority && styles.activeChipText]}>
              {priority}
            </Text>
          </AnimatedPressable>
        ))}
        {!!selectedPriority && (
          <AnimatedPressable onPress={() => setSelectedPriority(null)} style={styles.clearFilter}>
            <Text style={styles.clearFilterText}>Clear</Text>
          </AnimatedPressable>
        )}
      </View>
      <View style={styles.filterScrollWrap}>
        {CATEGORIES.map(category => (
          <AnimatedPressable
            key={category}
            onPress={() => setSelectedCategory(selectedCategory === category ? null : category)}
            style={[styles.categoryChip, selectedCategory === category && styles.activeCategoryChip]}
          >
            <Text style={[styles.chipText, selectedCategory === category && styles.activeChipText]}>
              {category}
            </Text>
          </AnimatedPressable>
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.canvas} />
      <FlatList
        data={visibleTasks}
        keyExtractor={item => item.id}
        renderItem={renderTask}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loading ? null : (
            <Animated.View entering={FadeInDown.springify()} style={styles.emptyState}>
              <View style={styles.emptyIconWrap}><Text style={styles.emptyIcon}>✦</Text></View>
              <Text style={styles.emptyTitle}>A little breathing room.</Text>
              <Text style={styles.emptyText}>
                {selectedSection === 'Today'
                  ? 'Nothing due today. Enjoy the space, or add a task when you are ready.'
                  : 'There is nothing in this view right now.'}
              </Text>
            </Animated.View>
          )
        }
        ListFooterComponent={loading ? <ActivityIndicator color={Colors.forest} style={styles.loadingIndicator} /> : null}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchTasks(true)}
            colors={[Colors.moonstone_blue]}
            tintColor={Colors.moonstone_blue}
          />
        }
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
      <Animated.View entering={ZoomIn.delay(240).springify()} style={styles.fabWrap}>
        <AnimatedPressable
          onPress={() => {setSelectedTask(null); setIsVisible(true);}}
          style={styles.fab}
          accessibilityRole="button"
          accessibilityLabel="Add a task"
        >
          <Text style={styles.fabPlus}>＋</Text>
          <Text style={styles.fabText}>New task</Text>
        </AnimatedPressable>
      </Animated.View>
      <ModalTask
        isVisible={isVisible}
        editingTask={selectedTask}
        setEditingTask={setSelectedTask}
        onBackdropPress={() => {
          setIsVisible(false);
          setSelectedTask(null);
        }}
        onTaskSaved={task => {
          dispatch(upsertTask(task));
          setSelectedTask(null);
        }}
        onTaskDeleted={taskId => {
          setSelectedTask(null);
          dispatch(removeTask(taskId));
        }}
      />
    </SafeAreaView>
  );
};

const AnimatedProgressBar = ({progress}) => {
  const value = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    width: `${Math.max(0, Math.min(value.value, 1)) * 100}%`,
  }));

  useEffect(() => {
    value.value = withTiming(progress, {duration: 720});
  }, [progress, value]);

  return (
    <View style={styles.progressTrack}>
      <Animated.View style={[styles.progressFill, animatedStyle]} />
    </View>
  );
};

const styles = {
  screen: {flex: 1, backgroundColor: Colors.canvas},
  listContent: {paddingBottom: normalize(112)},
  headerContainer: {paddingHorizontal: normalize(20), paddingBottom: normalize(8)},
  topBar: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: normalize(8)},
  greetingBlock: {flex: 1},
  dateEyebrow: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(8), letterSpacing: 1.4},
  greeting: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(14), marginTop: normalize(7)},
  firstName: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: normalize(27), lineHeight: normalize(34)},
  avatarButton: {padding: normalize(5), borderRadius: normalize(30), backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, shadowColor: '#203E35', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: {width: 0, height: 5}, elevation: 2},
  focusCard: {marginTop: normalize(18), backgroundColor: Colors.forest, borderRadius: normalize(24), padding: normalize(19), overflow: 'hidden'},
  focusOrb: {position: 'absolute', right: normalize(-52), top: normalize(-66), width: normalize(190), height: normalize(190), borderRadius: normalize(95), backgroundColor: 'rgba(255,255,255,0.055)'},
  focusTopRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  focusLabelWrap: {flexDirection: 'row', alignItems: 'center'},
  focusDot: {width: normalize(7), height: normalize(7), borderRadius: normalize(4), backgroundColor: Colors.mint, marginRight: normalize(7)},
  focusLabel: {fontFamily: Fonts.Poppins_Medium, color: Colors.mint, fontSize: normalize(8), letterSpacing: 1.3},
  focusPercent: {fontFamily: Fonts.Poppins_Medium, color: Colors.white, fontSize: normalize(11)},
  focusTitle: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.white, fontSize: normalize(20), marginTop: normalize(12)},
  focusSubtitle: {fontFamily: Fonts.Poppins_Regular, color: 'rgba(255,255,255,0.72)', fontSize: normalize(10), marginTop: normalize(2)},
  progressTrack: {height: normalize(5), borderRadius: normalize(3), backgroundColor: 'rgba(255,255,255,0.17)', marginTop: normalize(16), overflow: 'hidden'},
  progressFill: {height: '100%', borderRadius: normalize(3), backgroundColor: Colors.mint},
  focusFooter: {flexDirection: 'row', alignItems: 'center', marginTop: normalize(16)},
  focusMetricLabel: {fontFamily: Fonts.Poppins_Medium, color: 'rgba(255,255,255,0.55)', fontSize: normalize(7), letterSpacing: 1},
  focusMetric: {fontFamily: Fonts.Poppins_Medium, color: Colors.white, fontSize: normalize(10), marginTop: normalize(2)},
  focusDivider: {width: 1, height: normalize(27), backgroundColor: 'rgba(255,255,255,0.18)', marginHorizontal: normalize(22)},
  focusSpark: {marginLeft: 'auto', color: Colors.gold, fontSize: normalize(24)},
  sectionHeadingRow: {flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: normalize(24), marginBottom: normalize(12)},
  sectionEyebrow: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(7), letterSpacing: 1.2},
  heading: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: normalize(18), marginTop: normalize(2)},
  taskCountPill: {flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.mintSoft, borderRadius: normalize(12), paddingHorizontal: normalize(9), paddingVertical: normalize(5), marginBottom: normalize(2)},
  taskCount: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.forest, fontSize: normalize(10)},
  taskCountLabel: {fontFamily: Fonts.Poppins_Regular, color: Colors.forestLight, fontSize: normalize(8), marginLeft: normalize(4)},
  searchWrap: {height: normalize(46), flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: normalize(14), paddingHorizontal: normalize(12), marginBottom: normalize(12)},
  searchGlyph: {fontSize: normalize(22), color: Colors.muted, marginRight: normalize(8), marginTop: normalize(-3)},
  searchInput: {flex: 1, height: '100%', color: Colors.ink, fontFamily: Fonts.Poppins_Regular, fontSize: normalize(10), paddingVertical: 0},
  clearSearch: {width: normalize(26), height: normalize(26), borderRadius: normalize(13), alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.canvas},
  clearSearchText: {color: Colors.muted, fontSize: normalize(18), lineHeight: normalize(21)},
  sectionScrollWrap: {flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: normalize(-4), marginBottom: normalize(7)},
  sectionChip: {paddingHorizontal: normalize(12), paddingVertical: normalize(7), borderRadius: normalize(12), backgroundColor: '#EBEDE7', margin: normalize(3)},
  activeChip: {backgroundColor: Colors.forest},
  chipText: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(8)},
  activeChipText: {color: Colors.white},
  filterScrollWrap: {flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginHorizontal: normalize(-3), marginBottom: normalize(2)},
  priorityChip: {borderWidth: 1, borderColor: Colors.border, borderRadius: normalize(11), paddingHorizontal: normalize(9), paddingVertical: normalize(5), margin: normalize(3), backgroundColor: Colors.surface},
  activePriorityChip: {backgroundColor: Colors.mintSoft, borderColor: Colors.mint},
  categoryChip: {borderWidth: 1, borderColor: Colors.border, borderRadius: normalize(11), paddingHorizontal: normalize(9), paddingVertical: normalize(5), margin: normalize(3), backgroundColor: Colors.surface},
  activeCategoryChip: {backgroundColor: Colors.lavender, borderColor: '#D9D1EB'},
  clearFilter: {paddingHorizontal: normalize(8), paddingVertical: normalize(5)},
  clearFilterText: {color: Colors.forestLight, fontFamily: Fonts.Poppins_Medium, fontSize: normalize(8)},
  taskCard: {backgroundColor: Colors.surface, marginHorizontal: normalize(16), marginTop: normalize(11), padding: normalize(16), borderRadius: normalize(20), borderWidth: 1, borderColor: Colors.border, shadowColor: '#203E35', shadowOpacity: 0.045, shadowRadius: 11, shadowOffset: {width: 0, height: 4}, elevation: 1},
  completedCard: {backgroundColor: '#FAFBF9'},
  taskMetaRow: {flexDirection: 'row', alignItems: 'center', marginBottom: normalize(9)},
  priorityBadge: {fontFamily: Fonts.Poppins_Medium, fontSize: normalize(7), letterSpacing: 0.5, paddingHorizontal: normalize(8), paddingVertical: normalize(4), borderRadius: normalize(7), overflow: 'hidden'},
  highPriorityBadge: {backgroundColor: '#FBEAE6', color: '#B34D3B'},
  mediumPriorityBadge: {backgroundColor: Colors.mintSoft, color: Colors.forestLight},
  lowPriorityBadge: {backgroundColor: Colors.lavender, color: '#655A83'},
  categoryTag: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(8), marginLeft: normalize(8)},
  overdueBadge: {fontFamily: Fonts.Poppins_Medium, color: Colors.rose, fontSize: normalize(7), letterSpacing: 0.5, marginLeft: 'auto'},
  taskTitle: {color: Colors.ink, fontFamily: Fonts.Poppins_SemiBold, fontSize: normalize(13), lineHeight: normalize(19)},
  completedTitle: {color: Colors.muted, textDecorationLine: 'line-through'},
  description: {fontFamily: Fonts.Poppins_Regular, fontSize: normalize(9), color: '#65736D', marginTop: normalize(5), lineHeight: normalize(14)},
  dueRow: {flexDirection: 'row', alignItems: 'center', marginTop: normalize(11)},
  dueIcon: {fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(12), marginRight: normalize(6)},
  dueDate: {fontFamily: Fonts.Poppins_Medium, fontSize: normalize(8), color: Colors.forestLight},
  lateText: {color: Colors.rose},
  repeatLabel: {fontFamily: Fonts.Poppins_Regular, fontSize: normalize(7), color: Colors.muted, marginLeft: 'auto'},
  memoryNoteWrap: {flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#FAF6EC', padding: normalize(9), borderRadius: normalize(10), marginTop: normalize(10)},
  memoryGlyph: {fontSize: normalize(10), color: '#B98A3C', marginRight: normalize(6)},
  memoryNote: {flex: 1, fontFamily: Fonts.Poppins_Regular, fontSize: normalize(8), color: '#786A52', lineHeight: normalize(13)},
  checklist: {marginTop: normalize(13), paddingTop: normalize(10), borderTopWidth: 1, borderTopColor: Colors.border},
  checklistHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  checklistTitle: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(7), letterSpacing: 1},
  checklistCount: {fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(8)},
  checklistTrack: {height: normalize(3), borderRadius: 2, backgroundColor: '#EFF1EC', marginTop: normalize(6), marginBottom: normalize(6), overflow: 'hidden'},
  checklistFill: {height: '100%', backgroundColor: Colors.forestLight, borderRadius: 2},
  stepRow: {flexDirection: 'row', alignItems: 'center', paddingVertical: normalize(5)},
  stepCheck: {width: normalize(15), height: normalize(15), borderRadius: normalize(5), borderWidth: 1, borderColor: '#B7C4BC', alignItems: 'center', justifyContent: 'center', marginRight: normalize(8)},
  stepCheckDone: {backgroundColor: Colors.forestLight, borderColor: Colors.forestLight},
  stepCheckGlyph: {fontSize: normalize(9), color: Colors.white, lineHeight: normalize(12)},
  stepText: {flex: 1, fontFamily: Fonts.Poppins_Regular, fontSize: normalize(8), color: Colors.ink},
  stepDone: {textDecorationLine: 'line-through', color: Colors.muted},
  moreSteps: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(7), marginTop: normalize(2)},
  actionRow: {flexDirection: 'row', alignItems: 'center', gap: normalize(7), marginTop: normalize(13)},
  editButton: {flex: 1, minHeight: normalize(35), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.canvas, borderRadius: normalize(11)},
  editActionText: {fontFamily: Fonts.Poppins_Medium, fontSize: normalize(8), color: Colors.ink},
  actionArrow: {fontSize: normalize(11), color: Colors.muted, marginLeft: normalize(5)},
  snoozeButton: {width: normalize(48), minHeight: normalize(35), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F2ED', borderRadius: normalize(11)},
  snoozeGlyph: {fontSize: normalize(12), color: Colors.muted},
  snoozeText: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(7), marginLeft: normalize(2)},
  completeButton: {flex: 1.4, minHeight: normalize(35), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.forestLight, borderRadius: normalize(11)},
  completeGlyph: {fontSize: normalize(11), color: Colors.mint, marginRight: normalize(5)},
  completeText: {fontFamily: Fonts.Poppins_Medium, fontSize: normalize(8), color: Colors.white},
  emptyState: {alignItems: 'center', paddingHorizontal: normalize(34), paddingTop: normalize(30), paddingBottom: normalize(16)},
  emptyIconWrap: {width: normalize(50), height: normalize(50), borderRadius: normalize(25), alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.mintSoft},
  emptyIcon: {fontSize: normalize(22), color: Colors.forestLight},
  emptyTitle: {fontFamily: Fonts.Poppins_SemiBold, fontSize: normalize(12), color: Colors.ink, marginTop: normalize(12)},
  emptyText: {textAlign: 'center', color: Colors.muted, fontFamily: Fonts.Poppins_Regular, fontSize: normalize(9), lineHeight: normalize(15), marginTop: normalize(5)},
  loadingIndicator: {margin: normalize(18)},
  fabWrap: {position: 'absolute', bottom: normalize(18), right: normalize(18)},
  fab: {height: normalize(48), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: normalize(18), borderRadius: normalize(24), backgroundColor: Colors.forest, shadowColor: Colors.forest, shadowOpacity: 0.25, shadowRadius: 13, shadowOffset: {width: 0, height: 7}, elevation: 6},
  fabPlus: {fontFamily: Fonts.Poppins_Regular, color: Colors.mint, fontSize: normalize(20), marginRight: normalize(5), marginTop: normalize(-2)},
  fabText: {fontFamily: Fonts.Poppins_Medium, color: Colors.white, fontSize: normalize(9)},
};

export default Home;
