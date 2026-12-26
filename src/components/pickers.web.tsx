import React from 'react';

import { Calendar } from './Calendar';
import type { DatePickerProps, TimePickerProps } from './pickerTypes';
import { TimeWheel } from './TimeWheel';

/** Tarayıcıda iOS seçicilerini andıran JS karşılıkları. */
export function DatePicker(props: DatePickerProps) {
  return <Calendar {...props} />;
}

export function TimePicker({ value, onChange }: TimePickerProps) {
  const d = new Date(value);
  return (
    <TimeWheel
      hours={d.getHours()}
      minutes={d.getMinutes()}
      onChange={onChange}
    />
  );
}
