import {Celebration, DrawCheck, EmptyIllustration, ExpandableDetails, SwipeTask} from '../../components/TaskMotion';
import DidYouKnow from '../../components/DidYouKnow';
import DailyTools from '../../components/DailyTools';
import {enter, leave, reposition} from '../../components/motion';
import BrandWordmark from '../../components/BrandWordmark';
import AnalogClock from '../../components/AnalogClock';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  FlatList,
  Platform,
  RefreshControl,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  FadeInDown,
  ZoomIn,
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
  const [expanded, setExpanded] = useState({});
  const [completing, setCompleting] = useState(null);
  const [celebrating, setCelebrating] = useState(false);
  const completionLock = useRef(new Set());
  useEffect(() => {if (!celebrating) return; const timer = setTimeout(() => setCelebrating(false), 2000); return () => clearTimeout(timer);}, [celebrating]);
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
  const today = startOfLocalDay(new Date());
  const nextPending = tasklist.reduce((first, task) => {
    const due = toDate(task.dateTime);
    if (task.status === 'completed' || !due) return first;
    return !first || due < toDate(first.dateTime) ? task : first;
  }, null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterCount = Number(Boolean(selectedPriority)) + Number(Boolean(selectedCategory));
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
    if (!currentUser || !task.id || completionLock.current.has(task.id)) return;
    completionLock.current.add(task.id);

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
      setCompleting(task.id);
      await new Promise(resolve => setTimeout(resolve, 400));
      setCompleting(null);
      if (toDate(task.dateTime) && isSameLocalDay(toDate(task.dateTime), new Date()) && !tasklist.some(other => other.id !== task.id && other.status !== 'completed' && toDate(other.dateTime) && isSameLocalDay(toDate(other.dateTime), new Date()))) setCelebrating(true);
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
    } finally {completionLock.current.delete(task.id); setCompleting(null);}
  }, [dispatch, fetchTasks, tasklist]);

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

  const presentedTasks = useRef(new Set());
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
      <SwipeTask disabled={item.status === 'completed' || completing === item.id} onComplete={() => handleMarkComplete(item)} onReschedule={() => handleEditTask(item)}>
      <Animated.View
        entering={presentedTasks.current.has(item.id) ? undefined : enter[Math.min(index, 3)]}
        onLayout={() => presentedTasks.current.add(item.id)}
        exiting={leave}
        layout={reposition}
        style={[styles.taskCard, item.status === 'completed' && styles.completedCard]}
      >
        {completing === item.id && <Animated.View entering={FadeIn.duration(250)} pointerEvents="none" style={{position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#C9F0DF', borderRadius: 20, opacity: 0.4}} />}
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
        <AnimatedPressable onPress={() => setExpanded(previous => ({...previous, [item.id]: !previous[item.id]}))} accessibilityRole="button" accessibilityState={{expanded: !!expanded[item.id]}} style={{paddingVertical: 10}}><Text style={styles.filterText}>{expanded[item.id] ? 'Hide notes & checklist  −' : 'Notes & checklist  ＋'}</Text></AnimatedPressable>
        {expanded[item.id] && <ExpandableDetails>
        {!!item.taskInfo && <Text style={styles.description}>{item.taskInfo}</Text>}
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
            {checklist.map(step => (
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

          </View>
        )}
        {!!item.completionNote && item.status === 'completed' && (
          <View style={styles.memoryNoteWrap}>
            <Text style={styles.memoryGlyph}>✦</Text>
            <Text style={styles.memoryNote}>Outcome · {item.completionNote}</Text>
          </View>
        )}
        </ExpandableDetails>}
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
              {completing === item.id ? <DrawCheck /> : <Text style={styles.completeGlyph}>✓</Text>}
              <Text style={styles.completeText}>Complete</Text>
            </AnimatedPressable>
          )}
        </View>
      </Animated.View>
      </SwipeTask>
    );
  };

  const hasFilters = Boolean(filterCount || searchText.trim());
  const suggestion = selectedSection === 'Today' && !hasFilters ? nextPending : null;
  const createTask = () => {
    setSelectedTask(null);
    setIsVisible(true);
  };
  const clearFilters = () => {
    setSearchText('');
    setSelectedPriority(null);
    setSelectedCategory(null);
  };

  const header = (
    <View style={styles.headerContainer}>
      <Animated.View entering={FadeInDown.duration(460)} style={styles.topBar}>
        <View style={styles.greetingBlock}>
          <BrandWordmark size={17} />
        </View>
        <AnimatedPressable
          onPress={() => props.navigation.openDrawer()}
          style={styles.avatarButton}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
        >
          <ProfileAvatar name={userName} avatarEmoji={avatarEmoji} size={39} />
        </AnimatedPressable>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(90).duration(350)} style={styles.calendarCard}>
        <View style={styles.calendarCopy}>
          <Text style={styles.calendarGreeting}>{getGreeting()}, {firstName}</Text>
          <Text style={styles.focusLabel}>{today.toLocaleDateString(undefined, {month: 'long', year: 'numeric'}).toUpperCase()}</Text>
          <Text style={styles.calendarDay}>{today.getDate()}</Text>
          <Text style={styles.weekday}>{today.toLocaleDateString(undefined, {weekday: 'long'})}</Text>
        </View>
        <AnalogClock size={120} />
      </Animated.View>

      <DidYouKnow active={isFocused && !isVisible} />

      <DailyTools tasks={tasklist} onTemplate={task => {setSelectedTask(task); setIsVisible(true);}} onReschedule={task => {setSelectedTask(task); setIsVisible(true);}} />

      <Animated.View entering={FadeInDown.delay(160).duration(400)} style={styles.sectionHeadingRow}>
        <View>

          <Text style={styles.heading}>{selectedSection === 'Today' ? 'Your tasks' : selectedSection}</Text>
        </View>
        <AnimatedPressable accessibilityRole="button" accessibilityState={{expanded: filtersOpen}}
          style={styles.filterToggle} onPress={() => setFiltersOpen(open => !open)}>
          <Text style={styles.filterText}>Filters{filterCount ? ' · ' + filterCount : ''} {filtersOpen ? '−' : '+'}</Text>
        </AnimatedPressable>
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
      {filtersOpen && <Animated.View entering={FadeInDown.duration(180)}>
      <View style={styles.filterScrollWrap}>
        {PRIORITIES.map(priority => (
          <AnimatedPressable
            key={priority}
            onPress={() => setSelectedPriority(selectedPriority === priority ? null : priority)}
            style={[styles.priorityChip, selectedPriority === priority && styles.activePriorityChip]}
          >
            <Text style={[styles.chipText, selectedPriority === priority && styles.filterText]}>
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
            <Text style={[styles.chipText, selectedCategory === category && styles.filterText]}>
              {category}
            </Text>
          </AnimatedPressable>
        ))}
      </View>
      </Animated.View>}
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
              <EmptyIllustration active={isFocused && !isVisible} />
              <Text style={styles.emptyTitle}>
                {hasFilters ? 'No matching tasks' : selectedSection === 'Today' ? 'Your day is clear' : 'No tasks in this view'}
              </Text>
              {suggestion ? (
                <AnimatedPressable accessibilityRole="button" onPress={() => handleEditTask(suggestion)} style={styles.suggestion}>
                  <Text style={styles.suggestionLabel}>{toDate(suggestion.dateTime) < today ? 'OVERDUE' : 'COMING UP'}</Text>
                  <Text style={styles.suggestionTitle}>{suggestion.taskTitle}</Text>
                  <Text style={styles.filterText}>{formatTaskDateTime(suggestion.dateTime)}   ›</Text>
                </AnimatedPressable>
              ) : (
                <AnimatedPressable accessibilityRole="button" onPress={hasFilters ? clearFilters : createTask} style={styles.emptyAction}>
                  <Text style={styles.filterText}>{hasFilters ? 'Clear search and filters' : '＋  Plan a task'}</Text>
                </AnimatedPressable>
              )}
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
      {celebrating && <Celebration />}
      <Animated.View entering={ZoomIn.delay(240).springify()} style={styles.fabWrap}>
        <AnimatedPressable
          onPress={createTask}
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
        onBackdropPress={() => setIsVisible(false)}
        onTaskSaved={task => dispatch(upsertTask(task))}
        onTaskDeleted={taskId => dispatch(removeTask(taskId))}
      />
    </SafeAreaView>
  );
};

const styles = {
  calendarCard: {flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.forest, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 24, marginTop: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', shadowColor: Colors.forest, shadowOpacity: 0.14, shadowRadius: 18, shadowOffset: {width: 0, height: 8}, elevation: 3},
  calendarCopy: {flex: 1, paddingRight: 10},
  calendarGreeting: {fontFamily: Fonts.Poppins_Medium, color: '#E9F4EC', fontSize: 12, marginBottom: 5},
  calendarDay: {fontFamily: Platform.select({ios: 'Georgia', android: 'serif'}), color: '#FFF5DC', fontSize: 54, lineHeight: 62},
  weekday: {fontFamily: Fonts.Poppins_Medium, color: Colors.mint, fontSize: 15},
  suggestion: {alignSelf: 'stretch', marginTop: 12, padding: 16, backgroundColor: Colors.mintSoft, borderRadius: 16},
  suggestionLabel: {color: Colors.forestLight, fontFamily: Fonts.Poppins_Medium, fontSize: 11, letterSpacing: 1},
  suggestionTitle: {color: Colors.ink, fontFamily: Fonts.Poppins_SemiBold, fontSize: 18, marginVertical: 4},
  emptyAction: {minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 12, marginTop: 8, backgroundColor: Colors.mintSoft},
  filterToggle: {minHeight: 44, justifyContent: 'center', paddingHorizontal: 10},
  filterText: {color: Colors.forest, fontFamily: Fonts.Poppins_Medium, fontSize: 13},
  screen: {flex: 1, backgroundColor: Colors.canvas},
  listContent: {paddingBottom: normalize(112)},
  headerContainer: {paddingHorizontal: normalize(20), paddingBottom: normalize(8)},
  topBar: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: normalize(8)},
  greetingBlock: {flex: 1},
  greeting: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: 13, marginTop: 2},
  avatarButton: {padding: normalize(4), borderRadius: normalize(30), backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, shadowColor: '#203E35', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: {width: 0, height: 5}, elevation: 2},
  focusLabel: {fontFamily: Fonts.Poppins_Medium, color: Colors.mint, fontSize: normalize(8), letterSpacing: 1.3},
  sectionHeadingRow: {flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: normalize(24), marginBottom: normalize(12)},
  heading: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: normalize(18), marginTop: normalize(2)},
  searchWrap: {height: normalize(46), flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderWidth: 1, borderColor: 'rgba(255,255,255,0.92)', borderRadius: normalize(14), paddingHorizontal: normalize(12), marginBottom: normalize(12)},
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
  taskCard: {backgroundColor: Colors.surface, marginHorizontal: normalize(16), marginTop: normalize(11), padding: normalize(16), borderRadius: normalize(20), borderWidth: 1, borderColor: 'rgba(255,255,255,0.94)', shadowColor: '#203E35', shadowOpacity: 0.065, shadowRadius: 14, shadowOffset: {width: 0, height: 5}, elevation: 2},
  completedCard: {backgroundColor: '#FAFBF9'},
  taskMetaRow: {flexDirection: 'row', alignItems: 'center', marginBottom: normalize(9)},
  priorityBadge: {fontFamily: Fonts.Poppins_Medium, fontSize: normalize(7), letterSpacing: 0.5, paddingHorizontal: normalize(8), paddingVertical: normalize(4), borderRadius: normalize(7), overflow: 'hidden'},
  highPriorityBadge: {backgroundColor: '#FBEAE6', color: '#B34D3B'},
  mediumPriorityBadge: {backgroundColor: Colors.mintSoft, color: Colors.forestLight},
  lowPriorityBadge: {backgroundColor: Colors.lavender, color: '#655A83'},
  categoryTag: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(8), marginLeft: normalize(8)},
  overdueBadge: {fontFamily: Fonts.Poppins_Medium, color: Colors.rose, fontSize: normalize(7), letterSpacing: 0.5, marginLeft: 'auto'},
  taskTitle: {color: Colors.ink, fontFamily: Fonts.Poppins_SemiBold, fontSize: 18, lineHeight: 25},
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
  emptyState: {marginHorizontal: normalize(20), marginTop: 8, alignItems: 'flex-start', padding: 16, backgroundColor: Colors.surface, borderRadius: 18},
  emptyTitle: {fontFamily: Fonts.Poppins_SemiBold, fontSize: normalize(12), color: Colors.ink, marginTop: normalize(12)},
  loadingIndicator: {margin: normalize(18)},
  fabWrap: {position: 'absolute', bottom: normalize(18), right: normalize(18)},
  fab: {height: normalize(48), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: normalize(18), borderRadius: normalize(24), backgroundColor: Colors.forest, shadowColor: Colors.forest, shadowOpacity: 0.25, shadowRadius: 13, shadowOffset: {width: 0, height: 7}, elevation: 6},
  fabPlus: {fontFamily: Fonts.Poppins_Regular, color: Colors.mint, fontSize: normalize(20), marginRight: normalize(5), marginTop: normalize(-2)},
  fabText: {fontFamily: Fonts.Poppins_Medium, color: Colors.white, fontSize: normalize(9)},
};

export default Home;
