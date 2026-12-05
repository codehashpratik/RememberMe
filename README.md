# RememberMe

RememberMe is a React Native task app with due-time reminders, recurring tasks, checklists, and a searchable memory log.

## Features

- Create, edit, delete, complete, and snooze tasks.
- Set a due date and time, priority, category, reminder, and repeat rule.
- Group tasks into Today, Upcoming, Overdue, Done, and All views.
- Search task titles, descriptions, memory notes, categories, and checklist steps.
- Add checklist steps, a reason to remember a task, and an optional completion note.
- Keep a local task cache for offline viewing and queued Firestore writes.
- Export and restore a JSON task backup from the app drawer.
- Schedule reminders on the device. Reminders do not use Firebase Cloud Functions or a paid notification service.

## Setup

Install JavaScript dependencies:

```sh
yarn install
```

For iOS, install CocoaPods dependencies and open the workspace in Xcode:

```sh
cd ios
bundle exec pod install
cd ..
yarn ios
```

For Android:

```sh
yarn android
```

The app uses React Native's New Architecture. Keep `newArchEnabled=true` in `android/gradle.properties` when building Android.

## Firebase and cost

Firebase Authentication and Cloud Firestore provide sign-in and cross-device task sync. The app does not deploy Cloud Functions or use Firebase Storage for reminders. Firebase Spark is a no-cost plan with usage quotas; if the project exceeds a quota, Firebase may pause that product until the quota resets. Keep the Firebase project on Spark and avoid enabling billing if a hard zero-cost backend is required.

Task reminders are scheduled locally on the user's device. On Android, allow notifications and exact alarms for precise timing. On iOS, allow notifications when prompted. If permission is denied, tasks still save and can be reminded after permissions are enabled in the drawer's Reminder settings.

Local scheduled reminders are device-specific. They do not notify another device unless the app is installed and the task is scheduled there too.

## Backup

Choose **Export task backup** in the drawer and save/share the JSON text somewhere safe. To restore it, choose **Restore task backup** and paste the JSON. Matching task IDs are updated, so importing the same backup twice will not create duplicate copies of those tasks.
