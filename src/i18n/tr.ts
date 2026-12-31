/**
 * Türkçe metinler. Sözlüğün biçimi buradan türetilir; en.ts aynı anahtarları
 * taşımak zorundadır.
 */
export const tr = {
  /** Yerel tarih/saat seçicinin dili */
  pickerLocale: 'tr-TR',

  months: [
    'Ocak',
    'Şubat',
    'Mart',
    'Nisan',
    'Mayıs',
    'Haziran',
    'Temmuz',
    'Ağustos',
    'Eylül',
    'Ekim',
    'Kasım',
    'Aralık',
  ],
  monthsShort: [
    'Oca',
    'Şub',
    'Mar',
    'Nis',
    'May',
    'Haz',
    'Tem',
    'Ağu',
    'Eyl',
    'Eki',
    'Kas',
    'Ara',
  ],
  /** Date#getDay() sırasıyla: Pazar = 0 */
  weekdays: [
    'Pazar',
    'Pazartesi',
    'Salı',
    'Çarşamba',
    'Perşembe',
    'Cuma',
    'Cumartesi',
  ],
  /** Takvim başlığı için, Pazartesi ile başlar */
  weekdayInitials: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'],
  today: 'Bugün',
  tomorrow: 'Yarın',
  yesterday: 'Dün',
  /** "27 Aralık", "3 Ocak 2027" */
  date: (day: number, month: string, year: number | null) =>
    year === null ? `${day} ${month}` : `${day} ${month} ${year}`,
  /** "27 Aralık Pazar" */
  dateWithWeekday: (date: string, weekday: string) => `${date} ${weekday}`,
  /** Bugün sekmesinin üst satırı: "27 Aralık · Pazar" */
  dateCaption: (date: string, weekday: string) => `${date} · ${weekday}`,
  /** "Yarın, 28 Aralık" */
  dayAndDate: (day: string, date: string) => `${day}, ${date}`,

  common: {
    cancel: 'Vazgeç',
    close: 'Kapat',
    back: 'Geri',
    undo: 'Geri al',
    closeMenu: 'Menüyü kapat',
    unexpectedError: 'Beklenmeyen hata',
  },

  tabs: {
    today: 'Bugün',
    upcoming: 'Yaklaşan',
    completed: 'Tamamlanan',
  },

  list: {
    /** Sayıdan sonra gelen kısım: "3 hatırlatıcı bekliyor" */
    waiting: (_n: number) => 'hatırlatıcı bekliyor',
    planned: (_n: number) => 'hatırlatıcı planlandı',
    done: (_n: number) => 'hatırlatıcı tamamlandı',
    noneToday: 'Bugün için hatırlatıcı yok',
    noneUpcoming: 'Planlanmış hatırlatıcı yok',
    noneCompleted: 'Tamamlanan hatırlatıcı yok',
    emptyToday: {
      title: 'Aklında bir şey mi var?',
      subtitle: 'Yeni hatırlatıcı eklemek için sağ alttaki artıya dokun.',
    },
    emptyUpcoming: {
      title: 'Yarın ve sonrası',
      subtitle: 'İleri tarihli hatırlatıcıların burada gün gün sıralanır.',
    },
    emptyCompleted: {
      title: 'Tamamladıkların burada',
      subtitle: 'Bitirdiğin hatırlatıcılar bu listede toplanır.',
    },
    overdue: 'Geciken',
    dueToday: 'Bugün',
    searchPlaceholder: 'Hatırlatıcılarda ara',
    search: 'Ara',
    clearSearch: 'Aramayı temizle',
    noResults: 'Sonuç yok',
    noResultsFor: (query: string) =>
      `“${query}” ile eşleşen hatırlatıcı bulunamadı.`,
    add: 'Yeni hatırlatıcı',
    settings: 'Ayarlar',
    clearCompleted: 'Tamamlananları sil',
    clearAll: 'Tümünü sil',
    confirmClearTitle: 'Tamamlananlar silinsin mi?',
    confirmClearMessage: (n: number) =>
      `${n} tamamlanmış hatırlatıcı kalıcı olarak silinecek.`,
    confirmClearAction: 'Hepsini sil',
    notificationsOff: 'Bildirimler kapalı',
    notificationsOffDetail: 'Zamanı gelen hatırlatıcılar için bildirim gelmez.',
    turnOn: 'Aç',
  },

  row: {
    overdue: (when: string) => `Gecikti · ${when}`,
    completed: (when: string) => `Tamamlandı · ${when}`,
    snoozed: 'Ertelendi',
    markDone: 'Tamamlandı olarak işaretle',
    markUndone: 'Tamamlanmadı olarak işaretle',
    enlargeImage: 'Görseli büyüt',
    delete: 'Sil',
  },

  repeat: {
    none: 'Yok',
    h1: 'Saatte bir',
    h2: '2 saatte bir',
    h3: '3 saatte bir',
    h4: '4 saatte bir',
    h6: '6 saatte bir',
    h8: '8 saatte bir',
    h12: '12 saatte bir',
    daily: 'Her gün',
    weekly: 'Her hafta',
    monthly: 'Her ay',
  },

  snooze: {
    title: 'Ertele',
    /** Kutucuk yazıları */
    '10m': '10 dk',
    '1h': '1 saat',
    tomorrow: 'Yarın',
    later: 'sonra',
    /** Menü satırları */
    in10m: '10 dakika sonra',
    in1h: '1 saat sonra',
    tomorrowAt: (time: string) => `Yarın ${time}`,
    a11y: (label: string) => `${label} ertele`,
  },

  editor: {
    newTitle: 'Yeni hatırlatıcı',
    editTitle: 'Düzenle',
    save: 'Kaydet',
    add: 'Ekle',
    titlePlaceholder: 'Ne hatırlatayım?',
    titleLabel: 'Başlık',
    notePlaceholder: 'Not ekle',
    noteLabel: 'Not',
    nextWeek: 'Gelecek hafta',
    date: 'Tarih',
    time: 'Saat',
    repeat: 'Tekrar',
    pastHint: 'Bu saat geçti; bildirim gönderilmez.',
    monthlyHint: (day: number) =>
      `Her ayın ${day}. günü hatırlatılır; daha kısa aylarda ayın son günü.`,
    hourlyHint:
      'Sık tekrarlarda bildirimler yaklaşık bir gün ilerisine kadar planlanır; uygulamayı açtıkça yenilenir.',
    image: 'Görsel',
    camera: 'Kamera',
    library: 'Galeri',
    takePhoto: 'Kamerayla çek',
    chooseFromLibrary: 'Galeriden seç',
    openImage: 'Görseli tam ekran aç',
    removeImage: 'Görseli kaldır',
    done: 'Tamamlandı',
    markUndone: 'Tamamlanmadı olarak işaretle',
    delete: 'Hatırlatıcıyı sil',
    pickErrors: {
      unavailable: 'Bu cihazda kamera kullanılamıyor.',
      permission: 'Erişim izni yok. Ayarlar’dan izin verebilirsin.',
      error: 'Görsel eklenemedi. Yeniden dener misin?',
    },
  },

  actions: {
    done: 'Tamamlandı',
    edit: 'Düzenle',
    delete: 'Sil',
    notFound: 'Hatırlatıcı bulunamadı',
    completed: 'Tamamlandı',
  },

  toast: {
    completed: 'Tamamlandı',
    next: (when: string) => `Tamamlandı · Sonraki: ${when}`,
    snoozed: (when: string) => `Ertelendi · ${when}`,
    deleted: 'Hatırlatıcı silindi',
    cleared: 'Tamamlananlar silindi',
  },

  notification: {
    done: 'Tamamlandı',
    snooze10m: '10 dk ertele',
    snooze1h: '1 saat ertele',
    snoozeTomorrow: 'Yarına ertele',
    at: (time: string) => `Saat ${time}`,
    now: 'Şimdi',
  },

  viewer: {
    closeImage: 'Görseli kapat',
    attachedImage: 'Ekli görsel',
  },

  picker: {
    previousMonth: 'Önceki ay',
    nextMonth: 'Sonraki ay',
    hour: 'Saat',
    minute: 'Dakika',
  },

  settings: {
    title: 'Ayarlar',
    appearance: 'Görünüm',
    themeSystem: 'Sistem',
    themeLight: 'Açık',
    themeDark: 'Koyu',
    themeHint: 'Sistem seçiliyken telefonunun görünümü izlenir.',
    language: 'Dil',
    notifications: 'Bildirimler',
    permission: 'Bildirim izni',
    permissionOn: 'Açık',
    permissionOff: 'Kapalı',
    permissionUnknown: 'Sorulmadı',
    permissionHint:
      'İzin kapalıyken hatırlatıcılar için bildirim gelmez. Değiştirmek için dokun.',
    sound: 'Bildirim sesi',
    general: 'Genel',
    haptics: 'Titreşim',
    timeZone: 'Saat dilimi',
    timeZoneHint: 'Saat dilimi telefonundan alınır.',
    version: (v: string) => `Sürüm ${v}`,
    privacy:
      'Hatırlatıcıların yalnızca bu telefonda saklanır. Hesap ya da sunucu yoktur.',
  },
};

export type Strings = typeof tr;
