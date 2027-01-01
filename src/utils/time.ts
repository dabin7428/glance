import type { TimeFormat } from '../types';

export const WEEKDAYS_LONG = [
  '星期日',
  '星期一',
  '星期二',
  '星期三',
  '星期四',
  '星期五',
  '星期六',
];

export const WEEKDAYS_SHORT = [
  '週日',
  '週一',
  '週二',
  '週三',
  '週四',
  '週五',
  '週六',
];

export const MONTHS_LONG = [
  '一月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '十一月',
  '十二月',
];

export const MONTHS_SHORT = [
  '1月',
  '2月',
  '3月',
  '4月',
  '5月',
  '6月',
  '7月',
  '8月',
  '9月',
  '10月',
  '11月',
  '12月',
];

export interface CityClockInfo {
  hoursDisplay: string;
  minutesDisplay: string;
  ampm: string;
  hour24: number;
  minute: number;
  minutesSinceMidnight: number;
  longDate: string;
  shortDate: string;
  daySerial: number;
}

export function pad2(n: number): string {
  return n < 10 ? '0' + String(n) : String(n);
}

export function formatHourMinute(
  h: number,
  m: number,
  timeFormat: TimeFormat
): string {
  if (timeFormat === '24h') {
    return pad2(h) + ':' + pad2(m);
  }

  var ampm = h >= 12 ? '下午' : '上午';
  var h12 = h % 12;

  return ampm + ' ' + String(h12 === 0 ? 12 : h12) + ':' + pad2(m);
}

export function formatTimeAgo(
  timeMs: number,
  nowMs: number,
  verbose?: boolean
): string {
  var diffMin = Math.max(0, Math.round((nowMs - timeMs) / 60000));

  if (verbose) {
    if (diffMin < 1) return '剛剛更新';

    if (diffMin < 60) {
      return String(diffMin) + ' 分鐘前';
    }

    var hrsV = Math.floor(diffMin / 60);
    var minsV = diffMin % 60;

    if (hrsV < 24) {
      return minsV > 0
        ? String(hrsV) + ' 小時 ' + String(minsV) + ' 分鐘前'
        : String(hrsV) + ' 小時前';
    }

    return String(Math.floor(hrsV / 24)) + ' 天前';
  }

  if (diffMin < 60) {
    return String(Math.max(1, diffMin)) + ' 分鐘前';
  }

  var hrs = Math.floor(diffMin / 60);

  if (hrs < 24) {
    return String(hrs) + ' 小時前';
  }

  return String(Math.floor(hrs / 24)) + ' 天前';
}

/**
 * Safari 12 相容時區計算。
 * 優先使用 Open-Meteo 提供的精確 UTC 時差，
 * 保留原有夏令時間處理及舊版瀏覽器相容性。
 */
export function getCityClock(
  nowMs: number,
  utcOffsetSeconds: number | undefined,
  timeFormat: TimeFormat
): CityClockInfo {
  var offsetSec =
    typeof utcOffsetSeconds === 'number'
      ? utcOffsetSeconds
      : -new Date(nowMs).getTimezoneOffset() * 60;

  var shifted = new Date(nowMs + offsetSec * 1000);

  var year = shifted.getUTCFullYear();
  var month = shifted.getUTCMonth();
  var day = shifted.getUTCDate();
  var weekday = shifted.getUTCDay();
  var hour24 = shifted.getUTCHours();
  var minute = shifted.getUTCMinutes();
  var second = shifted.getUTCSeconds();

  var hoursDisplay: string;
  var ampm = '';

  if (timeFormat === '24h') {
    hoursDisplay = pad2(hour24);
  } else {
    ampm = hour24 >= 12 ? '下午' : '上午';

    var h12 = hour24 % 12;
    hoursDisplay = String(h12 === 0 ? 12 : h12);
  }

  var daySerial = Math.floor(
    Date.UTC(year, month, day) / 86400000
  );

  return {
    hoursDisplay: hoursDisplay,
    minutesDisplay: pad2(minute),
    ampm: ampm,
    hour24: hour24,
    minute: minute,
    minutesSinceMidnight: hour24 * 60 + minute + second / 60,

    longDate:
      WEEKDAYS_LONG[weekday] +
      '，' +
      MONTHS_LONG[month] +
      String(day) +
      '日',

    shortDate:
      WEEKDAYS_SHORT[weekday] +
      ' ' +
      MONTHS_SHORT[month] +
      String(day) +
      '日',

    daySerial: daySerial,
  };
}

/**
 * 回傳城市與本地的時差。
 * 保留原始格式，供 CityCard 轉換成中文標籤。
 */
export function formatHourOffset(
  cityOffsetSeconds: number,
  homeOffsetSeconds: number
): string {
  var diffHours = Math.round(
    (cityOffsetSeconds - homeOffsetSeconds) / 3600
  );

  if (diffHours === 0) {
    return 'SAME';
  }

  return (diffHours > 0 ? '+' : '') + String(diffHours) + 'h';
}

export function parseMinutesFromHHMM(
  hhmm: string,
  fallback: number
): number {
  if (!hhmm || hhmm.indexOf(':') === -1) {
    return fallback;
  }

  var parts = hhmm.split(':');
  var h = parseInt(parts[0], 10);
  var m = parseInt(parts[1], 10);

  if (isNaN(h) || isNaN(m)) {
    return fallback;
  }

  return h * 60 + m;
}

export function formatClockHHMM(
  hhmm: string,
  timeFormat: TimeFormat
): string {
  var mins = parseMinutesFromHHMM(hhmm, -1);

  if (mins < 0) {
    return hhmm;
  }

  return formatHourMinute(
    Math.floor(mins / 60) % 24,
    mins % 60,
    timeFormat
  );
}

export function formatHourlyLabel(
  isoTime: string,
  timeFormat: TimeFormat
): string {
  var tIdx = isoTime.indexOf('T');

  if (tIdx === -1 || tIdx + 3 > isoTime.length) {
    return isoTime;
  }

  var h = parseInt(
    isoTime.slice(tIdx + 1, tIdx + 3),
    10
  );

  if (isNaN(h)) {
    return isoTime;
  }

  if (timeFormat === '24h') {
    return pad2(h) + ':00';
  }

  var ampm = h >= 12 ? '下午' : '上午';
  var h12 = h % 12;

  return ampm + ' ' + String(h12 === 0 ? 12 : h12);
}

export function isNightQuietHours(
  hour24: number,
  startHour: number,
  endHour: number
): boolean {
  if (startHour === endHour) {
    return false;
  }

  if (startHour > endHour) {
    return hour24 >= startHour || hour24 < endHour;
  }

  return hour24 >= startHour && hour24 < endHour;
}

export function formatWeekdayFromISO(
  isoDate: string,
  isFirstDay: boolean
): string {
  if (isFirstDay) {
    return '今天';
  }

  var parts = isoDate.split('-');

  if (parts.length !== 3) {
    return isoDate;
  }

  var y = parseInt(parts[0], 10);
  var m = parseInt(parts[1], 10);
  var d = parseInt(parts[2], 10);

  if (isNaN(y) || isNaN(m) || isNaN(d)) {
    return isoDate;
  }

  var dt = new Date(Date.UTC(y, m - 1, d));

  return WEEKDAYS_SHORT[dt.getUTCDay()];
}

/**
 * 計算天文月相。
 * 0.00 = 新月
 * 0.25 = 上弦月
 * 0.50 = 滿月
 * 0.75 = 下弦月
 */
export function getMoonPhase(nowMs: number): number {
  var knownNewMoonMs = 947182440000;
  var synodicMonthMs = 29.53058867 * 86400000;

  var cycles = (nowMs - knownNewMoonMs) / synodicMonthMs;
  var phase = cycles - Math.floor(cycles);

  return phase < 0 ? phase + 1 : phase;
}
