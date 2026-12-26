export interface DatePickerProps {
  /** Seçili an (epoch ms); yalnızca gün kısmı kullanılır */
  value: number;
  now: number;
  onChange: (year: number, month: number, day: number) => void;
}

export interface TimePickerProps {
  /** Seçili an (epoch ms); yalnızca saat/dakika kısmı kullanılır */
  value: number;
  onChange: (hours: number, minutes: number) => void;
}
