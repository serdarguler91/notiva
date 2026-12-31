import {
  addMonthsClamped,
  formatDateCaption,
  formatDayLabel,
  formatEditorDate,
  formatGroupTitle,
  tomorrowMorning,
} from '../src/domain/dates';
import { setLang, upper } from '../src/i18n/locale';
import {
  DEFAULT_BUDGET,
  alertTimes,
  planNotifications,
} from '../src/domain/planner';
import {
  nextOccurrenceAfter,
  occurrenceAt,
  occurrencesAfter,
} from '../src/domain/recurrence';
import {
  applyDraft,
  buildSections,
  completeReminder,
  createReminder,
  foldText,
  searchReminders,
  snoozeReminder,
} from '../src/domain/reminders';
import type { Reminder, Repeat } from '../src/domain/types';

const at = (y: number, m: number, d: number, h = 9, min = 0) =>
  new Date(y, m - 1, d, h, min, 0, 0).getTime();

const ymd = (ts: number) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${
    d.getMonth() + 1
  }-${d.getDate()} ${d.getHours()}:${d.getMinutes()}`;
};

let seq = 0;
const make = (dueAt: number, repeat: Repeat = 'none', title = 'İş'): Reminder =>
  createReminder(
    { title, note: '', dueAt, repeat, image: null },
    dueAt - 1000,
    `r${(seq += 1)}`,
  );

describe('aylık tekrar', () => {
  it('kısa aylarda ayın son gününe sabitlenir, sonra 31e döner', () => {
    const anchor = at(2027, 1, 31);
    expect(ymd(occurrenceAt(anchor, 'monthly', 1))).toBe('2027-2-28 9:0');
    expect(ymd(occurrenceAt(anchor, 'monthly', 2))).toBe('2027-3-31 9:0');
    expect(ymd(occurrenceAt(anchor, 'monthly', 3))).toBe('2027-4-30 9:0');
    expect(ymd(occurrenceAt(anchor, 'monthly', 13))).toBe('2028-2-29 9:0');
  });

  it('yıl sonunu aşar', () => {
    expect(ymd(addMonthsClamped(at(2026, 12, 15), 1))).toBe('2027-1-15 9:0');
    expect(ymd(addMonthsClamped(at(2026, 11, 30), 3))).toBe('2027-2-28 9:0');
  });

  it('sonraki tekrar kesinlikle verilen andan sonradır', () => {
    const anchor = at(2027, 1, 31);
    expect(ymd(nextOccurrenceAfter(anchor, 'monthly', at(2027, 2, 28)))).toBe(
      '2027-3-31 9:0',
    );
    expect(
      ymd(nextOccurrenceAfter(anchor, 'monthly', at(2027, 2, 28, 8))),
    ).toBe('2027-2-28 9:0');
    expect(ymd(nextOccurrenceAfter(anchor, 'monthly', at(2026, 5, 1)))).toBe(
      '2027-1-31 9:0',
    );
  });
});

describe('günlük ve haftalık tekrar', () => {
  it('duvar saatini korur', () => {
    const anchor = at(2026, 12, 27, 7, 30);
    expect(ymd(occurrenceAt(anchor, 'daily', 5))).toBe('2027-1-1 7:30');
    expect(ymd(occurrenceAt(anchor, 'weekly', 2))).toBe('2027-1-10 7:30');
  });

  it('uzun aradan sonra da doğru tekrarı bulur', () => {
    const anchor = at(2026, 1, 5, 8, 0);
    const now = at(2026, 12, 27, 8, 0);
    expect(ymd(nextOccurrenceAfter(anchor, 'daily', now))).toBe(
      '2026-12-28 8:0',
    );
    expect(ymd(nextOccurrenceAfter(anchor, 'daily', now - 1))).toBe(
      '2026-12-27 8:0',
    );
    const next = nextOccurrenceAfter(anchor, 'weekly', now);
    expect(new Date(next).getDay()).toBe(new Date(anchor).getDay());
    expect(next).toBeGreaterThan(now);
    expect(next - now).toBeLessThanOrEqual(7 * 24 * 3600 * 1000 + 3600 * 1000);
  });

  it('artan sırada N tekrar üretir', () => {
    const list = occurrencesAfter(
      at(2026, 12, 27),
      'daily',
      at(2026, 12, 27),
      3,
    );
    expect(list.map(ymd)).toEqual([
      '2026-12-28 9:0',
      '2026-12-29 9:0',
      '2026-12-30 9:0',
    ]);
  });
});

describe('tamamlama ve erteleme', () => {
  it('tekrarsız iş tamamlanana geçer', () => {
    const r = completeReminder(make(at(2026, 12, 27)), at(2026, 12, 27, 10));
    expect(r.completedAt).toBe(at(2026, 12, 27, 10));
  });

  it('tekrarlı iş sıradaki tarihe geçer ve tamamlanmış sayılmaz', () => {
    const r = make(at(2026, 12, 27), 'daily');
    const done = completeReminder(r, at(2026, 12, 27, 10));
    expect(done.completedAt).toBeNull();
    expect(ymd(done.dueAt)).toBe('2026-12-28 9:0');
    // Vaktinden önce tamamlanırsa da bir sonrakine geçer.
    expect(ymd(completeReminder(r, at(2026, 12, 27, 8)).dueAt)).toBe(
      '2026-12-28 9:0',
    );
    // Günlerce gecikmişse aradakileri atlar.
    expect(ymd(completeReminder(r, at(2026, 12, 30, 12)).dueAt)).toBe(
      '2026-12-31 9:0',
    );
  });

  it('aylık iş tamamlanınca çapa günü korunur', () => {
    let r = make(at(2027, 1, 31), 'monthly');
    r = completeReminder(r, at(2027, 1, 31, 10));
    expect(ymd(r.dueAt)).toBe('2027-2-28 9:0');
    r = completeReminder(r, at(2027, 2, 28, 10));
    expect(ymd(r.dueAt)).toBe('2027-3-31 9:0');
  });

  it('erteleme seriyi kaydırmaz, tamamlayınca temizlenir', () => {
    const now = at(2026, 12, 27, 9, 5);
    const r = snoozeReminder(make(at(2026, 12, 27), 'daily'), '10m', now);
    expect(r.snoozedUntil).toBe(now + 10 * 60_000);
    expect(r.dueAt).toBe(at(2026, 12, 27));
    const done = completeReminder(r, now + 60_000);
    expect(done.snoozedUntil).toBeNull();
    expect(ymd(done.dueAt)).toBe('2026-12-28 9:0');
  });

  it('"yarın" ertesi gün 09:00 demektir', () => {
    expect(ymd(tomorrowMorning(at(2026, 12, 31, 23, 50)))).toBe('2027-1-1 9:0');
  });

  it('zaman değişince seri yeniden başlar', () => {
    const r = snoozeReminder(
      make(at(2026, 12, 27), 'weekly'),
      '1h',
      at(2026, 12, 27, 9),
    );
    const edited = applyDraft(
      r,
      {
        title: 'Yeni',
        note: '',
        dueAt: at(2027, 1, 3, 18),
        repeat: 'weekly',
        image: null,
      },
      at(2026, 12, 27, 9, 30),
    );
    expect(edited.anchorAt).toBe(at(2027, 1, 3, 18));
    expect(edited.snoozedUntil).toBeNull();
  });
});

describe('bölümler ve arama', () => {
  const now = at(2026, 12, 27, 12);

  it('geciken ve bugünkü işler Bugün, yarından sonrası Yaklaşan olur', () => {
    const overdue = make(at(2026, 12, 25));
    const today = make(at(2026, 12, 27, 23, 59));
    const tomorrow = make(at(2026, 12, 28, 0, 0));
    const done = completeReminder(make(at(2026, 12, 26)), now);
    const s = buildSections([tomorrow, done, today, overdue], now);
    expect(s.today.map(r => r.id)).toEqual([overdue.id, today.id]);
    expect(s.upcoming.map(r => r.id)).toEqual([tomorrow.id]);
    expect(s.completed.map(r => r.id)).toEqual([done.id]);
  });

  it('yarına ertelenen iş Yaklaşana geçer', () => {
    const r = snoozeReminder(make(at(2026, 12, 27, 10)), 'tomorrow', now);
    expect(buildSections([r], now).upcoming).toHaveLength(1);
  });

  it('Türkçe harfleri sadeleştirerek arar', () => {
    expect(foldText('ÇAY İÇ, Işık')).toBe('cay ic, isik');
    const a = make(now, 'none', 'Çiçekleri sula');
    const b = make(now, 'none', 'Işıkları kapat');
    expect(searchReminders([a, b], 'cicek').map(r => r.id)).toEqual([a.id]);
    expect(searchReminders([a, b], 'ISIK').map(r => r.id)).toEqual([b.id]);
    expect(searchReminders([a, b], '  ')).toEqual([]);
  });

  it('gün etiketleri', () => {
    expect(formatDayLabel(at(2026, 12, 27, 1), now)).toBe('Bugün');
    expect(formatDayLabel(at(2026, 12, 28, 23), now)).toBe('Yarın');
    expect(formatDayLabel(at(2026, 12, 26), now)).toBe('Dün');
    expect(formatDayLabel(at(2027, 1, 20), now)).toBe('20 Oca 2027');
  });
});

describe('gün içi tekrar', () => {
  const HOUR = 3600_000;
  const anchor = at(2026, 12, 27, 9);

  it('sabit aralıkla ilerler ve gece yarısını aşar', () => {
    expect(occurrenceAt(anchor, 'h2', 3)).toBe(anchor + 6 * HOUR);
    expect(occurrencesAfter(anchor, 'h8', at(2026, 12, 27, 12), 3)).toEqual([
      at(2026, 12, 27, 17),
      at(2026, 12, 28, 1),
      at(2026, 12, 28, 9),
    ]);
  });

  it('sıradaki tekrar şimdiden kesin olarak sonradır', () => {
    expect(nextOccurrenceAfter(anchor, 'h1', at(2026, 12, 27, 9))).toBe(
      at(2026, 12, 27, 10),
    );
    expect(nextOccurrenceAfter(anchor, 'h3', at(2026, 12, 29, 13, 30))).toBe(
      at(2026, 12, 29, 15),
    );
    expect(nextOccurrenceAfter(anchor, 'h12', at(2026, 12, 26))).toBe(anchor);
  });

  it('tamamlanınca sıradaki aralığa geçer, bildirimleri planlar', () => {
    const now = at(2026, 12, 27, 11, 20);
    const r = make(anchor, 'h2');
    const done = completeReminder(r, now);
    expect(done.completedAt).toBeNull();
    expect(done.dueAt).toBe(at(2026, 12, 27, 13));
    const plan = planNotifications([done], now);
    expect(plan.slice(0, 3).map(p => p.fireAt)).toEqual([
      at(2026, 12, 27, 13),
      at(2026, 12, 27, 15),
      at(2026, 12, 27, 17),
    ]);
    expect(plan[0].body).toBe('2 saatte bir · 13:00');
  });
});

describe('dil', () => {
  const now = at(2026, 12, 27, 12); // Pazar
  afterEach(() => setLang('tr'));

  it('Türkçe tarih biçimleri', () => {
    expect(formatDateCaption(now)).toBe('27 Aralık · Pazar');
    expect(formatEditorDate(at(2026, 12, 28, 9), now)).toBe('Yarın, 28 Aralık');
    expect(formatEditorDate(at(2027, 1, 3, 9), now)).toBe('3 Ocak 2027 Pazar');
    expect(formatGroupTitle(at(2026, 12, 28, 9), now)).toEqual({
      title: 'Yarın',
      detail: '28 Aralık Pazartesi',
    });
  });

  it('İngilizce tarih biçimleri ve bildirim metni', () => {
    setLang('en');
    expect(formatDayLabel(at(2026, 12, 28, 23), now)).toBe('Tomorrow');
    expect(formatDayLabel(at(2027, 1, 20), now)).toBe('20 Jan 2027');
    expect(formatDateCaption(now)).toBe('Sunday · 27 December');
    expect(formatGroupTitle(at(2026, 12, 30, 9), now)).toEqual({
      title: 'Wednesday',
      detail: '30 December',
    });
    const daily = make(at(2026, 12, 27, 18), 'daily');
    expect(planNotifications([daily], now)[0].body).toBe('Every day · 18:00');
    setLang('tr');
    expect(planNotifications([daily], now)[0].body).toBe('Her gün · 18:00');
  });

  it('büyük harf Türkçe kurallarıyla', () => {
    expect(upper('Geciken')).toBe('GECİKEN');
    expect(upper('Pazartesi · Işık')).toBe('PAZARTESİ · IŞIK');
    setLang('en');
    expect(upper('Waiting')).toBe('WAITING');
  });
});

describe('bildirim planı', () => {
  const now = at(2026, 12, 27, 12);

  it('geçmiş ve tamamlanmış işler için bildirim planlamaz', () => {
    const past = make(at(2026, 12, 27, 9));
    const done = completeReminder(make(at(2026, 12, 28)), now);
    expect(planNotifications([past, done], now)).toEqual([]);
  });

  it('geciken tekrarlı işin sonraki tekrarlarını planlar', () => {
    const r = make(at(2026, 12, 20), 'daily');
    const times = alertTimes(r, now);
    expect(ymd(times[0])).toBe('2026-12-28 9:0');
    expect(times).toHaveLength(14);
  });

  it('ertelenen süreye düşen tekrarları atlar', () => {
    const r: Reminder = {
      ...make(at(2026, 12, 27, 13), 'daily'),
      snoozedUntil: at(2026, 12, 29, 9, 30),
    };
    const times = alertTimes(r, now).map(ymd);
    expect(times.slice(0, 2)).toEqual(['2026-12-29 9:30', '2026-12-29 13:0']);
  });

  it('aynı girdide aynı kimlikleri üretir (çiftleme olmaz)', () => {
    const list = [make(at(2026, 12, 28), 'weekly'), make(at(2026, 12, 29))];
    const a = planNotifications(list, now);
    const b = planNotifications(list, now + 60_000);
    expect(b.map(p => p.id)).toEqual(a.map(p => p.id));
    expect(new Set(a.map(p => p.id)).size).toBe(a.length);
  });

  it('64 sınırının altında kalır ve her işin ilk uyarısına öncelik verir', () => {
    const dailies = Array.from({ length: 10 }, (_, i) =>
      make(at(2026, 12, 28, 6, i), 'daily'),
    );
    const far = make(at(2027, 6, 1));
    const plan = planNotifications([...dailies, far], now);
    expect(plan.length).toBe(DEFAULT_BUDGET);
    expect(plan.length).toBeLessThan(64);
    expect(plan.some(p => p.reminderId === far.id)).toBe(true);
    for (const d of dailies) {
      expect(plan.some(p => p.reminderId === d.id)).toBe(true);
    }
    // Zaman sırasına dizili
    expect([...plan].sort((x, y) => x.fireAt - y.fireAt)).toEqual(plan);
  });

  it('bütçeden fazla hatırlatıcı varsa en yakınları seçer', () => {
    const many = Array.from({ length: 80 }, (_, i) =>
      make(at(2027, 1, 1 + (i % 28), 9, i % 60)),
    );
    const plan = planNotifications(many, now);
    expect(plan).toHaveLength(DEFAULT_BUDGET);
    const cutoff = plan[plan.length - 1].fireAt;
    const skipped = many.filter(r => !plan.some(p => p.reminderId === r.id));
    expect(skipped.every(r => r.dueAt >= cutoff)).toBe(true);
  });
});
