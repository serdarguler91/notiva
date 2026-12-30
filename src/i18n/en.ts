import type { Strings } from './tr';

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const en: Strings = {
  // 24 saat biçimi uygulamadaki saat yazımıyla aynı kalsın.
  pickerLocale: 'en-GB',

  months: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  monthsShort: [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ],
  weekdays: [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ],
  weekdayInitials: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  today: 'Today',
  tomorrow: 'Tomorrow',
  yesterday: 'Yesterday',
  date: (day, month, year) =>
    year === null ? `${day} ${month}` : `${day} ${month} ${year}`,
  dateWithWeekday: (date, weekday) => `${weekday}, ${date}`,
  dateCaption: (date, weekday) => `${weekday} · ${date}`,
  dayAndDate: (day, date) => `${day}, ${date}`,

  common: {
    cancel: 'Cancel',
    close: 'Close',
    back: 'Back',
    undo: 'Undo',
    closeMenu: 'Close menu',
    unexpectedError: 'Unexpected error',
  },

  tabs: {
    today: 'Today',
    upcoming: 'Upcoming',
    completed: 'Completed',
  },

  list: {
    waiting: n => plural(n, 'reminder waiting', 'reminders waiting'),
    planned: n => plural(n, 'reminder scheduled', 'reminders scheduled'),
    done: n => plural(n, 'reminder completed', 'reminders completed'),
    noneToday: 'No reminders for today',
    noneUpcoming: 'No reminders scheduled',
    noneCompleted: 'No completed reminders',
    emptyToday: {
      title: 'Something on your mind?',
      subtitle: 'Tap the plus button at the bottom right to add a reminder.',
    },
    emptyUpcoming: {
      title: 'Tomorrow and beyond',
      subtitle: 'Reminders for later dates are listed here day by day.',
    },
    emptyCompleted: {
      title: 'Your completed reminders',
      subtitle: 'Reminders you finish are collected here.',
    },
    overdue: 'Overdue',
    dueToday: 'Today',
    searchPlaceholder: 'Search reminders',
    search: 'Search',
    clearSearch: 'Clear search',
    noResults: 'No results',
    noResultsFor: query => `No reminders match “${query}”.`,
    add: 'New reminder',
    settings: 'Settings',
    clearCompleted: 'Delete completed',
    confirmClearTitle: 'Delete completed reminders?',
    confirmClearMessage: n =>
      `${n} completed ${plural(
        n,
        'reminder',
        'reminders',
      )} will be permanently deleted.`,
    confirmClearAction: 'Delete all',
    notificationsOff: 'Notifications are off',
    notificationsOffDetail: 'You won’t be alerted when reminders are due.',
    turnOn: 'Turn on',
  },

  row: {
    overdue: when => `Overdue · ${when}`,
    completed: when => `Completed · ${when}`,
    snoozed: 'Snoozed',
    markDone: 'Mark as completed',
    markUndone: 'Mark as not completed',
    enlargeImage: 'Enlarge image',
  },

  repeat: {
    none: 'Never',
    daily: 'Every day',
    weekly: 'Every week',
    monthly: 'Every month',
  },

  snooze: {
    title: 'Snooze',
    '10m': '10 min',
    '1h': '1 hour',
    tomorrow: 'Tomorrow',
    later: 'later',
    in10m: 'In 10 minutes',
    in1h: 'In 1 hour',
    tomorrowAt: time => `Tomorrow ${time}`,
    a11y: label => `Snooze: ${label}`,
  },

  editor: {
    newTitle: 'New reminder',
    editTitle: 'Edit',
    save: 'Save',
    add: 'Add',
    titlePlaceholder: 'What should I remind you?',
    titleLabel: 'Title',
    notePlaceholder: 'Add a note',
    noteLabel: 'Note',
    nextWeek: 'Next week',
    date: 'Date',
    time: 'Time',
    repeat: 'Repeat',
    pastHint: 'This time has passed, so no notification will be sent.',
    monthlyHint: day =>
      `Repeats on day ${day} of each month, or on the last day of shorter months.`,
    image: 'Image',
    camera: 'Camera',
    library: 'Photos',
    takePhoto: 'Take a photo',
    chooseFromLibrary: 'Choose from photos',
    openImage: 'Open image full screen',
    removeImage: 'Remove image',
    done: 'Done',
    markUndone: 'Mark as not completed',
    delete: 'Delete reminder',
    pickErrors: {
      unavailable: 'The camera isn’t available on this device.',
      permission: 'Access was denied. You can allow it in Settings.',
      error: 'The image couldn’t be added. Please try again.',
    },
  },

  actions: {
    done: 'Done',
    edit: 'Edit',
    delete: 'Delete',
    notFound: 'Reminder not found',
    completed: 'Completed',
  },

  toast: {
    completed: 'Completed',
    next: when => `Completed · Next: ${when}`,
    snoozed: when => `Snoozed · ${when}`,
    deleted: 'Reminder deleted',
    cleared: 'Completed reminders deleted',
  },

  notification: {
    done: 'Done',
    snooze10m: 'Snooze 10 min',
    snooze1h: 'Snooze 1 hour',
    snoozeTomorrow: 'Snooze until tomorrow',
    at: time => `At ${time}`,
    now: 'Now',
  },

  viewer: {
    closeImage: 'Close image',
    attachedImage: 'Attached image',
  },

  picker: {
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    hour: 'Hour',
    minute: 'Minute',
  },

  settings: {
    title: 'Settings',
    appearance: 'Appearance',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeHint: 'System follows your phone’s appearance.',
    language: 'Language',
    notifications: 'Notifications',
    permission: 'Permission',
    permissionOn: 'On',
    permissionOff: 'Off',
    permissionUnknown: 'Not asked',
    permissionHint:
      'While permission is off, reminders can’t notify you. Tap to change it.',
    sound: 'Notification sound',
    general: 'General',
    haptics: 'Haptics',
    timeZone: 'Time zone',
    timeZoneHint: 'The time zone comes from your phone.',
    version: v => `Version ${v}`,
    privacy: 'Your reminders stay on this phone. No account, no server.',
  },
};
