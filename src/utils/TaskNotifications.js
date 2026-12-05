import {Platform} from 'react-native';
import notifee, {
  AndroidImportance,
  AndroidNotificationSetting,
  AuthorizationStatus,
  TriggerType,
} from 'react-native-notify-kit';
import {toDate} from './taskHelpers';

const CHANNEL_ID = 'task-reminders';
const REMINDER_PREFIX = 'task-reminder-';

export const getTaskReminderId = taskId => `${REMINDER_PREFIX}${taskId}`;

const ensureChannel = async () => {
  if (Platform.OS !== 'android') return;

  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Task reminders',
    description: 'Reminders for tasks you scheduled',
    importance: AndroidImportance.HIGH,
  });
};

export const requestTaskReminderPermission = async () => {
  await ensureChannel();
  const settings = await notifee.requestPermission();
  return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
};

export const openExactReminderSettings = async () => {
  if (Platform.OS === 'android') {
    await notifee.openAlarmPermissionSettings();
  }
};

export const openAppNotificationSettings = async () => {
  await notifee.openNotificationSettings(Platform.OS === 'android' ? CHANNEL_ID : undefined);
};

export const getExactReminderAccess = async () => {
  if (Platform.OS !== 'android') return true;
  const settings = await notifee.getNotificationSettings();
  return settings.android.alarm === AndroidNotificationSetting.ENABLED;
};

export const cancelTaskReminder = async taskId => {
  if (!taskId) return;
  await notifee.cancelTriggerNotification(getTaskReminderId(taskId));
};

export const cancelAllTaskReminders = async () => {
  await notifee.cancelTriggerNotifications();
};

export const scheduleTaskReminder = async task => {
  if (!task?.id || task.status === 'completed' || task.reminderEnabled === false) {
    if (task?.id) await cancelTaskReminder(task.id);
    return {scheduled: false, exact: false};
  }

  const date = toDate(task.dateTime);
  if (!date || date.getTime() <= Date.now()) {
    await cancelTaskReminder(task.id);
    return {scheduled: false, exact: false};
  }

  await ensureChannel();
  const settings = await notifee.getNotificationSettings();
  const allowed = settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
  if (!allowed) return {scheduled: false, exact: false, permissionDenied: true};

  const exact =
    Platform.OS !== 'android' ||
    settings.android.alarm === AndroidNotificationSetting.ENABLED;
  const trigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: date.getTime(),
  };

  if (Platform.OS === 'android') {
    trigger.alarmManager = exact ? {allowWhileIdle: true} : false;
  }

  await cancelTaskReminder(task.id);
  await notifee.createTriggerNotification(
    {
      id: getTaskReminderId(task.id),
      title: task.taskTitle || 'Task reminder',
      body: task.taskInfo || task.whyItMatters || 'It is time for this task.',
      data: {taskId: String(task.id)},
      android: {
        channelId: CHANNEL_ID,
        pressAction: {id: 'default'},
      },
      ios: {sound: 'default'},
    },
    trigger,
  );

  return {scheduled: true, exact};
};

export const syncTaskReminders = async tasks => {
  const settings = await notifee.getNotificationSettings();
  if (settings.authorizationStatus < AuthorizationStatus.AUTHORIZED) return;

  await ensureChannel();
  await notifee.cancelTriggerNotifications();

  const maxScheduled = Platform.OS === 'android' ? 48 : 60;
  const upcoming = (tasks || [])
    .filter(task => task.status !== 'completed' && task.reminderEnabled !== false)
    .map(task => ({task, date: toDate(task.dateTime)}))
    .filter(({date}) => date && date.getTime() > Date.now())
    .sort((first, second) => first.date - second.date)
    .slice(0, maxScheduled);

  for (const {task} of upcoming) {
    await scheduleTaskReminder(task);
  }
};
