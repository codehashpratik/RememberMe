import React, {useLayoutEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  Animated as NativeAnimated,
  PanResponder,
  Pressable,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import Modal from 'react-native-modal';
import Animated, {Layout} from 'react-native-reanimated';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import {useDispatch} from 'react-redux';
import {Colors, Fonts} from '../themes/Themes';
import normalize from '../utils/normalize';
import AnimatedPressable from './AnimatedPressable';
import DateTimePickerComponent from './DateTimePickerComponent';
import showMessage from '../utils/showMessage';
import {uploadTasktoDb, upsertTask} from '../redux/reducer/TaskReducer';
import {
  cancelTaskReminder,
  openAppNotificationSettings,
  openExactReminderSettings,
  requestTaskReminderPermission,
  scheduleTaskReminder,
} from '../utils/TaskNotifications';
import {toDate} from '../utils/taskHelpers';

const CATEGORIES = ['Personal', 'Work', 'Health', 'Errands'];
const PRIORITIES = ['High', 'Medium', 'Low'];
const REPEAT_RULES = [
  {value: 'none', label: 'Never'},
  {value: 'daily', label: 'Daily'},
  {value: 'weekdays', label: 'Weekdays'},
  {value: 'weekly', label: 'Weekly'},
];

const ModalTask = ({
  isVisible = false,
  onBackdropPress = () => {},
  editingTask = null,
  onTaskSaved = () => {},
  onTaskDeleted = () => {},
}) => {
  const drag = useRef(new NativeAnimated.Value(0)).current;
  const handleGesture = useMemo(() => {
    const settle = () => NativeAnimated.spring(drag, {
      toValue: 0, overshootClamping: true, useNativeDriver: false,
    }).start();
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, {dx, dy}) => dy > 4 && dy > Math.abs(dx),
      onPanResponderMove: (_, {dy}) => drag.setValue(Math.max(0, dy)),
      onPanResponderRelease: (_, {dy, vy}) => {
        if (dy >= 32 || (dy > 10 && vy > 0.5)) onBackdropPress();
        else settle();
      },
      onPanResponderTerminate: settle,
    });
  }, [drag, onBackdropPress]);
  useLayoutEffect(() => {
    if (isVisible) drag.setValue(0);
  }, [drag, isVisible]);
  const [priority, setPriority] = useState(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskInfo, setTaskInfo] = useState('');
  const [whyItMatters, setWhyItMatters] = useState('');
  const [completionNote, setCompletionNote] = useState('');
  const [category, setCategory] = useState('Personal');
  const [repeatRule, setRepeatRule] = useState('none');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [subtasks, setSubtasks] = useState([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [dateTime, setDateTime] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const shake = useRef(new NativeAnimated.Value(0)).current;
  const form = useRef(null);
  const positions = useRef({});
  const errors = {name: !taskTitle.trim(), date: !dateTime, priority: !priority};
  const fieldProps = key => ({
    onLayout: event => { positions.current[key] = event.nativeEvent.layout.y; },
    style: submitted && errors[key] ? {transform: [{translateX: shake}]} : undefined,
  });
  const invalid = key => submitted && errors[key];
  const [saving, setSaving] = useState(false);
  const dispatch = useDispatch();

  useLayoutEffect(() => {
    if (!isVisible) return;
    setSubmitted(false);
    setNewSubtask('');
    if (editingTask) {
      setTaskTitle(editingTask.taskTitle || '');
      setTaskInfo(editingTask.taskInfo || '');
      setWhyItMatters(editingTask.whyItMatters || '');
      setCompletionNote(editingTask.completionNote || '');
      setPriority(editingTask.priority || 'Medium');
      setCategory(editingTask.category || 'Personal');
      setRepeatRule(editingTask.repeatRule || 'none');
      setReminderEnabled(editingTask.reminderEnabled !== false);
      setSubtasks(editingTask.subtasks || []);
      setDateTime(toDate(editingTask.dateTime));
    } else {
      setTaskTitle('');
      setTaskInfo('');
      setWhyItMatters('');
      setCompletionNote('');
      setPriority(null);
      setCategory('Personal');
      setRepeatRule('none');
      setReminderEnabled(true);
      setSubtasks([]);
      setDateTime(null);
    }
  }, [editingTask, isVisible]);

  const handleClose = () => {
    onBackdropPress();
  };

  const handleAddSubtask = () => {
    const title = newSubtask.trim();
    if (!title) return;
    setSubtasks(current => [
      ...current,
      {id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title, done: false},
    ]);
    setNewSubtask('');
  };

  const toggleSubtask = id => {
    setSubtasks(current =>
      current.map(step => (step.id === id ? {...step, done: !step.done} : step)),
    );
  };

  const handleAddOrEditTask = async () => {
    const firstMissing = Object.keys(errors).find(key => errors[key]);
    if (firstMissing) {
      setSubmitted(true);
      form.current?.scrollTo({y: Math.max(0, (positions.current[firstMissing] || 0) - 36), animated: false});
      shake.stopAnimation();
      shake.setValue(0);
      NativeAnimated.sequence([-6, 6, -4, 4, 0].map(toValue =>
        NativeAnimated.timing(shake, {toValue, duration: 55, useNativeDriver: true}),
      )).start();
      return;
    }

    const data = {
      taskTitle: taskTitle.trim(),
      taskInfo: taskInfo.trim(),
      whyItMatters: whyItMatters.trim(),
      completionNote: completionNote.trim(),
      priority,
      category,
      repeatRule,
      reminderEnabled,
      subtasks,
      dateTime,
    };
    const currentUser = auth().currentUser;
    if (!currentUser) {
      Alert.alert('Sign in required', 'Please sign in to save this task.');
      return;
    }

    setSaving(true);
    try {
      let savedTask;
      if (editingTask?.id) {
        await firestore()
          .collection('users')
          .doc(currentUser.uid)
          .collection('tasks')
          .doc(editingTask.id)
          .update(data);
        savedTask = {...editingTask, ...data};
        dispatch(upsertTask(savedTask));
      } else {
        savedTask = await dispatch(
          uploadTasktoDb({...data, status: 'pending'}),
        ).unwrap();
      }

      if (reminderEnabled && savedTask.status !== 'completed') {
        try {
          const permissionGranted = await requestTaskReminderPermission();
          if (permissionGranted) {
            const result = await scheduleTaskReminder(savedTask);
            if (!result.exact && Platform.OS === 'android') {
              Alert.alert(
                'Allow precise reminders',
                'The task is saved, but Android may delay this reminder. Allow exact alarms for on-time alerts.',
                [
                  {text: 'Later', style: 'cancel'},
                  {text: 'Open settings', onPress: () => openExactReminderSettings()},
                ],
              );
            }
          } else {
            Alert.alert(
              'Turn on reminders',
              'The task is saved. Enable notifications in system settings to receive reminders.',
              [
                {text: 'Later', style: 'cancel'},
                {text: 'Open settings', onPress: () => openAppNotificationSettings()},
              ],
            );
          }
        } catch (_notificationError) {
          showMessage('Task saved, but the reminder could not be scheduled.');
        }
      } else if (savedTask.id) {
        await cancelTaskReminder(savedTask.id);
      }

      onTaskSaved(savedTask);
      showMessage(editingTask?.id ? 'Task updated.' : 'Task added.');
      handleClose();
    } catch (error) {
      Alert.alert('Could not save task', String(error?.message || error));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTask = () => {
    if (!editingTask?.id) return;

    Alert.alert('Delete task?', 'This task will be removed from your list.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const currentUser = auth().currentUser;
            if (!currentUser) throw new Error('User not authenticated');
            await firestore()
              .collection('users')
              .doc(currentUser.uid)
              .collection('tasks')
              .doc(editingTask.id)
              .delete();
            await cancelTaskReminder(editingTask.id);
            onTaskDeleted(editingTask.id);
            showMessage('Task deleted.');
            handleClose();
          } catch (error) {
            Alert.alert('Could not delete task', String(error?.message || error));
          }
        },
      },
    ]);
  };

  return (
    <Modal
      statusBarTranslucent
      deviceHeight={Platform.OS === 'android' ? Dimensions.get('screen').height : undefined}
      isVisible={isVisible}
      onBackdropPress={handleClose}
      onBackButtonPress={handleClose}
      backdropOpacity={0.42}
      animationIn="slideInUp"
      animationOut="slideOutDown"
      animationInTiming={260}
      animationOutTiming={260}
      useNativeDriver={false}
      backdropTransitionOutTiming={0}
      useNativeDriverForBackdrop
      style={styles.modalBackdrop}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOuter}
      >
        <NativeAnimated.View style={[styles.sheetBody, {transform: [{translateY: drag}]}]}>
          <View style={styles.toolbar}>
            <View style={styles.handleArea} {...handleGesture.panHandlers}>
              <View pointerEvents="none" style={styles.sheetHandle} />
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close task form"
              style={styles.closeButton} onPress={handleClose}>
              <Text style={styles.closeLabel}>×</Text>
            </Pressable>
          </View>
        <ScrollView
          ref={form}
          style={styles.modal}
          contentContainerStyle={styles.modalContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator
        >
          <View style={styles.sheetHeading}>
            <Text style={styles.eyebrow}>{editingTask?.id ? 'MAKE A SMALL TWEAK' : 'MAKE SPACE FOR IT'}</Text>
            <Text style={styles.title}>{editingTask?.id ? 'Refine your task.' : 'What matters today?'}</Text>
            <Text style={styles.subtitle}>Give it a time, a little context, and room to happen.</Text>
          </View>
          <NativeAnimated.View {...fieldProps('name')}>
          <TextInput
            value={taskTitle}
            onChangeText={setTaskTitle}
            placeholder="Give it a clear name"
            placeholderTextColor={Colors.muted}
            style={[styles.input, styles.titleInput, invalid('name') && styles.invalid]}
            maxLength={120}
            returnKeyType="next"
          />
            {invalid('name') && <FieldError>Task name is required.</FieldError>}
          </NativeAnimated.View>
          <TextInput
            value={taskInfo}
            onChangeText={setTaskInfo}
            placeholder="Description (optional)"
            placeholderTextColor={Colors.muted}
            style={[styles.input, styles.multilineInput]}
            multiline
            maxLength={500}
          />
          <TextInput
            value={whyItMatters}
            onChangeText={setWhyItMatters}
            placeholder="Why this one matters (optional)"
            placeholderTextColor={Colors.muted}
            style={[styles.input, styles.memoryInput]}
            maxLength={240}
          />
          {editingTask?.status === 'completed' && (
            <TextInput
              value={completionNote}
              onChangeText={setCompletionNote}
              placeholder="What happened? (optional memory note)"
              placeholderTextColor={Colors.muted}
              style={[styles.input, styles.multilineInput]}
              multiline
              maxLength={500}
            />
          )}

          <Text style={styles.label}>WHEN</Text>
          <NativeAnimated.View {...fieldProps('date')}>
            <DateTimePickerComponent dateTime={dateTime} setDateTime={setDateTime} invalidStyle={invalid('date') && styles.invalid} />
            {invalid('date') && <FieldError>Date and time are required.</FieldError>}
          </NativeAnimated.View>

          <Text style={styles.label}>PRIORITY</Text>
          <NativeAnimated.View {...fieldProps('priority')}>
          <View style={[styles.optionRow, invalid('priority') && styles.invalid]}>
            {PRIORITIES.map(value => (
              <OptionChip
                key={value}
                label={value}
                selected={priority === value}
                onPress={() => setPriority(value)}
              />
            ))}
          </View>
            {invalid('priority') && <FieldError>Priority is required.</FieldError>}
          </NativeAnimated.View>

          <Text style={styles.label}>CATEGORY</Text>
          <View style={styles.optionRow}>
            {CATEGORIES.map(value => (
              <OptionChip
                key={value}
                label={value}
                selected={category === value}
                onPress={() => setCategory(value)}
              />
            ))}
          </View>

          <Text style={styles.label}>REPEAT</Text>
          <View style={styles.optionRow}>
            {REPEAT_RULES.map(rule => (
              <OptionChip
                key={rule.value}
                label={rule.label}
                selected={repeatRule === rule.value}
                onPress={() => setRepeatRule(rule.value)}
              />
            ))}
          </View>

          <View style={styles.switchRow}>
            <View style={{flex: 1}}>
              <Text style={styles.reminderTitle}>A gentle nudge</Text>
              <Text style={styles.helperText}>A notification at the chosen time on this device</Text>
            </View>
            <Switch
              value={reminderEnabled}
              onValueChange={setReminderEnabled}
              trackColor={{false: '#CBD5E1', true: Colors.sea_Green}}
            />
          </View>

          <Text style={styles.label}>Checklist</Text>
          {subtasks.map(step => (
            <Animated.View key={step.id} layout={Layout.springify().damping(18)} style={styles.subtaskRow}>
              <AnimatedPressable onPress={() => toggleSubtask(step.id)} style={styles.checkTap}>
                <View style={[styles.checkMark, step.done && styles.checkMarkDone]}>
                  {step.done && <Text style={styles.checkGlyph}>✓</Text>}
                </View>
              </AnimatedPressable>
              <Text style={[styles.subtaskText, step.done && styles.subtaskDone]}>
                {step.title}
              </Text>
              <AnimatedPressable
                style={styles.removeStepButton}
                onPress={() => setSubtasks(current => current.filter(item => item.id !== step.id))}
                accessibilityLabel={`Remove ${step.title}`}
              >
                <Text style={styles.removeStep}>×</Text>
              </AnimatedPressable>
            </Animated.View>
          ))}
          <View style={styles.addStepRow}>
            <TextInput
              value={newSubtask}
              onChangeText={setNewSubtask}
              placeholder="Add a checklist step"
              placeholderTextColor={Colors.muted}
              style={[styles.input, styles.stepInput]}
              onSubmitEditing={handleAddSubtask}
              returnKeyType="done"
            />
            <AnimatedPressable style={styles.addStepButton} onPress={handleAddSubtask}>
              <Text style={styles.addStepText}>Add</Text>
            </AnimatedPressable>
          </View>

          <AnimatedPressable
            disabled={saving}
            onPress={handleAddOrEditTask}
            style={[styles.saveButton, saving && {opacity: 0.65}]}
          >
            <Text style={styles.saveButtonText}>
              {saving ? 'Saving…' : editingTask?.id ? 'Save changes' : 'Add to my day  →'}
            </Text>
          </AnimatedPressable>
          {editingTask?.id && (
            <AnimatedPressable style={styles.deleteButton} onPress={handleDeleteTask}>
              <Text style={styles.deleteButtonText}>Delete task</Text>
            </AnimatedPressable>
          )}
          <AnimatedPressable style={styles.cancelButton} onPress={handleClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </AnimatedPressable>
        </ScrollView>
        </NativeAnimated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const FieldError = ({children}) => (
  <Text accessibilityLiveRegion="polite" style={styles.errorText}>ⓘ  {children}</Text>
);

const OptionChip = ({label, selected, onPress}) => (
  <AnimatedPressable
    onPress={onPress}
    style={[styles.optionChip, selected && styles.selectedOption]}
  >
    <Text style={[styles.optionText, selected && styles.selectedOptionText]}>{label}</Text>
  </AnimatedPressable>
);

const styles = {
  invalid: {borderColor: '#B53239', borderWidth: 1.5, borderRadius: 12},
  errorText: {color: '#A52430', fontFamily: Fonts.Poppins_Medium, fontSize: 13, marginTop: 4},
  modalBackdrop: {margin: 0, justifyContent: 'flex-end'},
  modalOuter: {width: '100%', height: '94%', alignItems: 'center'},
  sheetBody: {flex: 1, width: '100%', backgroundColor: Colors.canvas, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden'},
  toolbar: {height: 48, flexDirection: 'row', alignItems: 'center'},
  closeButton: {position: 'absolute', right: 8, minHeight: 44, paddingHorizontal: 14, justifyContent: 'center'},
  closeLabel: {fontFamily: Fonts.Poppins_Medium, fontSize: 28, color: Colors.forest},
  handleArea: {height: 48, flex: 1, alignItems: 'center', justifyContent: 'center'},
  sheetHandle: {width: normalize(40), height: normalize(4), borderRadius: 3, backgroundColor: '#C7D0C9'},
  modal: {width: '100%', flex: 1, backgroundColor: Colors.canvas, borderTopLeftRadius: normalize(28), borderTopRightRadius: normalize(28)},
  modalContent: {paddingHorizontal: normalize(21), paddingTop: normalize(10), paddingBottom: normalize(26)},
  sheetHeading: {marginBottom: normalize(8)},
  eyebrow: {fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(7), letterSpacing: 1.4},
  title: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: normalize(20), lineHeight: normalize(27), marginTop: normalize(5)},
  subtitle: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(9), lineHeight: normalize(14), marginTop: normalize(2)},
  input: {
    minHeight: normalize(44),
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: normalize(12),
    backgroundColor: Colors.surface,
    paddingHorizontal: normalize(13),
    marginTop: normalize(8),
    color: Colors.ink,
    fontFamily: Fonts.Poppins_Regular,
    fontSize: normalize(10),
  },
  titleInput: {fontFamily: Fonts.Poppins_Medium, fontSize: normalize(12), minHeight: normalize(50)},
  memoryInput: {backgroundColor: '#FAF6EC', borderColor: '#EFE4CD'},
  multilineInput: {minHeight: normalize(58), textAlignVertical: 'top', paddingTop: normalize(11)},
  label: {fontFamily: Fonts.Poppins_Medium, color: Colors.muted, fontSize: normalize(7), letterSpacing: 1.15, marginTop: normalize(16)},
  helperText: {fontFamily: Fonts.Poppins_Regular, color: 'rgba(255,255,255,0.68)', fontSize: normalize(8), marginTop: normalize(2)},
  optionRow: {flexDirection: 'row', flexWrap: 'wrap', marginTop: normalize(3)},
  optionChip: {paddingVertical: normalize(7), paddingHorizontal: normalize(11), borderWidth: 1, borderColor: Colors.border, borderRadius: normalize(13), marginRight: normalize(6), marginTop: normalize(6), backgroundColor: Colors.surface},
  selectedOption: {backgroundColor: Colors.forest, borderColor: Colors.forest},
  optionText: {fontFamily: Fonts.Poppins_Medium, fontSize: normalize(8), color: Colors.muted},
  selectedOptionText: {color: Colors.white},
  switchRow: {flexDirection: 'row', alignItems: 'center', marginTop: normalize(18), padding: normalize(13), backgroundColor: Colors.forest, borderRadius: normalize(15)},
  reminderTitle: {fontFamily: Fonts.Poppins_Medium, color: Colors.white, fontSize: normalize(9)},
  subtaskRow: {flexDirection: 'row', alignItems: 'center', paddingVertical: normalize(7), paddingHorizontal: normalize(10), borderRadius: normalize(11), backgroundColor: Colors.surface, marginTop: normalize(5)},
  checkTap: {paddingRight: normalize(8), paddingVertical: normalize(2)},
  checkMark: {width: normalize(17), height: normalize(17), borderWidth: 1, borderColor: '#B7C4BC', borderRadius: normalize(6), alignItems: 'center', justifyContent: 'center'},
  checkMarkDone: {backgroundColor: Colors.forestLight, borderColor: Colors.forestLight},
  checkGlyph: {fontSize: normalize(9), color: Colors.white, lineHeight: normalize(11)},
  subtaskText: {flex: 1, color: Colors.ink, fontFamily: Fonts.Poppins_Regular, fontSize: normalize(8)},
  subtaskDone: {textDecorationLine: 'line-through', color: Colors.muted},
  removeStepButton: {paddingHorizontal: normalize(5), paddingVertical: normalize(2)},
  removeStep: {fontSize: normalize(17), color: '#98A2A0'},
  addStepRow: {flexDirection: 'row', alignItems: 'center', marginTop: normalize(3)},
  stepInput: {flex: 1},
  addStepButton: {paddingHorizontal: normalize(13), paddingVertical: normalize(10), marginLeft: normalize(7), backgroundColor: Colors.mintSoft, borderRadius: normalize(10), marginTop: normalize(8)},
  addStepText: {fontFamily: Fonts.Poppins_Medium, color: Colors.forest, fontSize: normalize(8)},
  saveButton: {marginTop: normalize(19), minHeight: normalize(48), paddingVertical: normalize(12), borderRadius: normalize(14), backgroundColor: Colors.forest, alignItems: 'center', justifyContent: 'center', shadowColor: Colors.forest, shadowOpacity: 0.15, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 3},
  saveButtonText: {fontFamily: Fonts.Poppins_Medium, color: Colors.white, fontSize: normalize(10)},
  deleteButton: {paddingVertical: normalize(12), alignItems: 'center'},
  deleteButtonText: {fontFamily: Fonts.Poppins_Medium, color: Colors.rose, fontSize: normalize(9)},
  cancelButton: {paddingVertical: normalize(8), alignItems: 'center'},
  cancelText: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: normalize(9)},
};

export default ModalTask;
