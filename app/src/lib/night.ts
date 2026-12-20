// 夜の時間帯(design.md 5.3)。この間は、端末がライトでも夜の配色にする。端末の時計で決める
export const NIGHT_START_HOUR = 19;
export const NIGHT_END_HOUR = 6;

export function isNight(now: Date): boolean {
  const hour = now.getHours();
  return hour >= NIGHT_START_HOUR || hour < NIGHT_END_HOUR;
}

// 次に昼と夜が切り替わる時刻(次の 6:00 か 19:00)
export function nextSwitch(now: Date): Date {
  const next = new Date(now);
  next.setMinutes(0, 0, 0);
  const hour = now.getHours();
  if (hour < NIGHT_END_HOUR) {
    next.setHours(NIGHT_END_HOUR);
  } else if (hour < NIGHT_START_HOUR) {
    next.setHours(NIGHT_START_HOUR);
  } else {
    next.setDate(next.getDate() + 1);
    next.setHours(NIGHT_END_HOUR);
  }
  return next;
}
