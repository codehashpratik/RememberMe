export const toDate = value => {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value.toDate === 'function') return value.toDate();

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const startOfLocalDay = value => {
  const date = toDate(value) || new Date();
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

export const getNextOccurrence = (value, repeatRule) => {
  const date = toDate(value);
  if (
    !date ||
    !['daily', 'weekdays', 'weekly'].includes(repeatRule)
  ) return null;

  const next = new Date(date);
  const advance = () => {
    if (repeatRule === 'daily') next.setDate(next.getDate() + 1);
    if (repeatRule === 'weekly') next.setDate(next.getDate() + 7);
    if (repeatRule === 'weekdays') {
      do {
        next.setDate(next.getDate() + 1);
      } while (next.getDay() === 0 || next.getDay() === 6);
    }
  };

  do {
    advance();
  } while (next.getTime() <= Date.now());

  return next;
};

export const formatTaskDateTime = value => {
  const date = toDate(value);
  if (!date) return 'No due date';

  const today = startOfLocalDay(new Date());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const taskDay = startOfLocalDay(date);
  const time = date.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});

  if (taskDay.getTime() === today.getTime()) return `Today at ${time}`;
  if (taskDay.getTime() === tomorrow.getTime()) return `Tomorrow at ${time}`;
  return `${date.toLocaleDateString()} at ${time}`;
};

export const isSameLocalDay = (firstValue, secondValue) => {
  const first = toDate(firstValue);
  const second = toDate(secondValue);
  return Boolean(
    first &&
      second &&
      first.getFullYear() === second.getFullYear() &&
      first.getMonth() === second.getMonth() &&
      first.getDate() === second.getDate(),
  );
};
