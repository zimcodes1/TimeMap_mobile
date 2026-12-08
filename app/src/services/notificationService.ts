import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { notificationsAPI } from '@/api/notificationsAPI';
import { secureStore } from '@/lib/storage/secureStore';
import { Session } from '@/types';

const REMINDER_LEAD_MS = 30 * 60 * 1000; // 30 minutes before start
const REMINDER_HORIZON_MS = 7 * 24 * 60 * 60 * 1000; // next 7 days
const MAX_SCHEDULED_REMINDERS = 50;

// Configure foreground presentation behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Configure Android notification channels using the device's default sound and alert settings.
 */
export async function setupAndroidNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    // 1. Urgent alerts: Cancellations, Venue Shifts, Postponements, Rescheduled Exams
    await Notifications.setNotificationChannelAsync('timemap-urgent', {
      name: 'Urgent Schedule Alerts',
      description: 'Immediate alerts for lecture cancellations, venue shifts, and exam updates',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#EF4444',
      enableLights: true,
      enableVibrate: true,
      showBadge: true,
    });

    // 2. Schedule Updates: Timetable publications, invigilation duties, report responses
    await Notifications.setNotificationChannelAsync('timemap-updates', {
      name: 'Timetable & Exam Updates',
      description: 'Published lecture timetables, exam schedules, and status updates',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200],
      lightColor: '#10B981',
      enableLights: true,
      enableVibrate: true,
      showBadge: true,
    });

    // 3. Reminders: 30-minute class, exam, and event reminders (standard notification, not an alarm)
    await Notifications.setNotificationChannelAsync('timemap-reminders', {
      name: 'Class & Exam Reminders',
      description: '30-minute reminders before scheduled lectures, exams, and events',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200],
      lightColor: '#10B981',
      enableLights: true,
      enableVibrate: true,
      showBadge: true,
    });
  } catch (error) {
    console.warn('[NotificationService] Error setting up Android channels:', error);
  }
}

/**
 * Request OS permission and register device push token with the backend.
 * Prefers Expo Push Token (compatible with Expo Push API on the backend)
 * and falls back to native FCM device token if needed.
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (!Device.isDevice) {
    console.log('[NotificationService] Push notifications require a physical device.');
    return null;
  }

  try {
    // Ensure Android channels are configured
    await setupAndroidNotificationChannels();

    // 1. Check existing permission status
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    // 2. Request permission if not already granted
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('[NotificationService] Notification permission was denied by user.');
      return null;
    }

    // 3. Retrieve Expo Push Token (preferred) or fall back to raw device push token
    let pushToken: string | null = null;
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      (Constants as any).easConfig?.projectId ??
      'd7ed4b06-f5b2-43d6-b9cc-4532ef6ac788';

    try {
      const expoToken = await Notifications.getExpoPushTokenAsync({ projectId });
      pushToken = expoToken.data;
    } catch (expoErr) {
      console.warn('[NotificationService] getExpoPushTokenAsync failed, falling back to device token:', expoErr);
      try {
        const deviceTokenResult = await Notifications.getDevicePushTokenAsync();
        pushToken = deviceTokenResult.data;
      } catch (deviceErr) {
        console.warn('[NotificationService] getDevicePushTokenAsync also failed:', deviceErr);
      }
    }

    if (!pushToken) {
      console.warn('[NotificationService] Failed to obtain push token.');
      return null;
    }

    // 4. Register with Django backend
    const platform = Platform.OS === 'android' ? 'android' : Platform.OS === 'ios' ? 'ios' : 'web';
    await notificationsAPI.registerDeviceToken(pushToken, platform);

    // 5. Cache token in SecureStore
    await secureStore.savePushToken(pushToken);
    console.log('[NotificationService] Push token registered successfully:', pushToken);

    return pushToken;
  } catch (err) {
    console.warn('[NotificationService] Registration error (non-blocking):', err);
    return null;
  }
}

/**
 * Deactivate device token with backend and clear local cache on logout.
 */
export async function unregisterForPushNotificationsAsync(): Promise<void> {
  try {
    const cachedToken = await secureStore.getPushToken();
    if (cachedToken) {
      await notificationsAPI.deactivateDeviceToken(cachedToken);
      console.log('[NotificationService] Device token deactivated.');
    }
  } catch (err) {
    console.warn('[NotificationService] Unregister error:', err);
  } finally {
    await secureStore.clearPushToken().catch(() => {});
  }
}

/**
 * Check if notifications are currently permitted by the OS.
 */
export async function isPushPermissionGrantedAsync(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

/**
 * Set application icon badge count.
 */
export async function setBadgeCountAsync(count: number): Promise<void> {
  try {
    await Notifications.setBadgeCountAsync(Math.max(0, count));
  } catch (err) {
    console.warn('[NotificationService] setBadgeCountAsync error:', err);
  }
}

export interface NotificationPayloadData {
  notificationId?: string;
  type?: string;
  relatedModel?: string;
  relatedId?: string;
  channelId?: string;
  actionRoute?: string;
}

export function parseNotificationData(rawData?: Record<string, any> | null): NotificationPayloadData | null {
  if (!rawData) return null;
  return {
    notificationId: rawData.notification_id || rawData.notificationId,
    type: rawData.type,
    relatedModel: rawData.related_model || rawData.relatedModel,
    relatedId:
      rawData.related_id || rawData.relatedId
        ? String(rawData.related_id || rawData.relatedId)
        : undefined,
    channelId: rawData.channel_id || rawData.channelId,
    actionRoute: rawData.action_route || rawData.actionRoute,
  };
}

/**
 * Check if the app was launched from a cold start by tapping a notification.
 */
export async function getInitialNotificationPayloadAsync(): Promise<NotificationPayloadData | null> {
  try {
    const response = await Notifications.getLastNotificationResponseAsync();
    if (!response) return null;
    const rawData = response.notification.request.content.data as Record<string, any> | undefined;
    return parseNotificationData(rawData);
  } catch {
    return null;
  }
}

/**
 * Attach listeners for foreground reception and notification tray taps.
 * Returns a cleanup function to unsubscribe.
 */
export function setupNotificationListeners(
  onNotificationTapped?: (data: NotificationPayloadData) => void,
  onNotificationReceived?: (notification: Notifications.Notification) => void,
): () => void {
  // Listener 1: Foreground notification received
  const receivedSubscription = Notifications.addNotificationReceivedListener((notification) => {
    onNotificationReceived?.(notification);
  });

  // Listener 2: User tapped a notification in the system tray
  const responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const rawData = response.notification.request.content.data as Record<string, any>;
    const parsed = parseNotificationData(rawData);
    if (parsed) {
      onNotificationTapped?.(parsed);
    }
  });

  return () => {
    receivedSubscription.remove();
    responseSubscription.remove();
  };
}

function parseSessionStartMs(dateStr: string, startTimeStr: string): number | null {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const [hour, minute] = startTimeStr.split(':').map(Number);
    if (!year || !month || !day || Number.isNaN(hour)) return null;
    return new Date(year, month - 1, day, hour, minute || 0, 0).getTime();
  } catch {
    return null;
  }
}

/**
 * Sync local 30-minute reminder notifications for upcoming non-cancelled sessions/exams.
 * Cancels previously scheduled session reminders before rescheduling so there are no duplicates.
 */
export async function syncUpcomingSessionReminders(sessions: Session[]): Promise<void> {
  if (!Device.isDevice || Platform.OS === 'web') return;

  try {
    const granted = await isPushPermissionGrantedAsync();
    if (!granted) return;

    await setupAndroidNotificationChannels();

    // Cancel all existing session-reminder local notifications
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((req) => (req.content.data as Record<string, any> | undefined)?.kind === 'session-reminder')
        .map((req) => Notifications.cancelScheduledNotificationAsync(req.identifier))
    );

    const now = Date.now();
    const horizon = now + REMINDER_HORIZON_MS;

    const upcoming = sessions
      .filter((s) => s.status !== 'cancelled' && s.date && s.startTime)
      .map((s) => {
        const startMs = parseSessionStartMs(s.date, s.startTime);
        if (!startMs) return null;
        const triggerMs = startMs - REMINDER_LEAD_MS;
        return { session: s, triggerMs };
      })
      .filter(
        (item): item is { session: Session; triggerMs: number } =>
          item !== null && item.triggerMs > now && item.triggerMs <= horizon
      )
      .sort((a, b) => a.triggerMs - b.triggerMs)
      .slice(0, MAX_SCHEDULED_REMINDERS);

    for (const { session, triggerMs } of upcoming) {
      const isExam = Boolean(session.isExam);
      const title = isExam
        ? `Exam in 30 mins: ${session.course.code}`
        : `Class in 30 mins: ${session.course.code}`;
      const body = `${session.course.title} at ${session.venue.name} (${session.startTime} – ${session.endTime})`;

      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound: 'default',
          data: {
            kind: 'session-reminder',
            type: isExam ? 'exam_reminder' : 'lecture_reminder',
            relatedModel: isExam ? 'ExamSitting' : 'LectureSession',
            relatedId: session.id,
            actionRoute: isExam ? '/(tabs)/calendar' : `/sessions/${session.id}`,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(triggerMs),
          channelId: 'timemap-reminders',
        },
      });
    }
  } catch (err) {
    console.warn('[NotificationService] Failed to sync upcoming reminders:', err);
  }
}
