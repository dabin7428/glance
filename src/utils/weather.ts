import type { CityWeather, DailyForecast, TempUnit, WeatherKind } from '../types';

export interface WeatherDescriptor {
  label: string;
  kind: WeatherKind;
}

export function describeWMO(code: number): WeatherDescriptor {
  if (code === 0) return { label: '晴朗', kind: 'clear' };
  if (code === 1) return { label: '大致晴朗', kind: 'clear' };
  if (code === 2) return { label: '局部多雲', kind: 'partly-cloudy' };
  if (code === 3) return { label: '陰天', kind: 'cloudy' };
  if (code === 45 || code === 48) return { label: '有霧', kind: 'fog' };
  if ([51, 53, 55, 56, 57].includes(code)) return { label: '毛毛雨', kind: 'drizzle' };
  if ([61, 80].includes(code)) return { label: '小雨', kind: 'rain' };
  if ([63, 66, 81].includes(code)) return { label: '降雨', kind: 'rain' };
  if ([65, 67, 82].includes(code)) return { label: '大雨', kind: 'rain' };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: '降雪', kind: 'snow' };
  if ([95, 96, 99].includes(code)) return { label: '雷雨', kind: 'storm' };
  return { label: '局部多雲', kind: 'partly-cloudy' };
}

function convertTemp(tempC: number, units: TempUnit): number {
  if (units === 'C') return Math.round(tempC);
  return Math.round((tempC * 9) / 5 + 32);
}

export function formatTemp(tempC: number, units: TempUnit): string {
  return String(convertTemp(tempC, units)) + '°';
}

export function formatWind(windKmh: number, units: TempUnit): string {
  if (units === 'C') return String(Math.round(windKmh)) + ' 公里/時';
  return String(Math.round(windKmh * 0.621371)) + ' 英里/時';
}

export function formatTempDeltaYesterday(
  deltaC: number | null | undefined,
  units: TempUnit
): string | null {
  if (typeof deltaC !== 'number' || isNaN(deltaC)) return null;

  var delta = units === 'C' ? Math.round(deltaC) : Math.round((deltaC * 9) / 5);

  if (delta === 0) return '與昨天相同';
  if (delta > 0) return '較昨天高 ' + String(delta) + '°';
  return '較昨天低 ' + String(Math.abs(delta)) + '°';
}

function formatLowVisibility(
  meters: number | undefined,
  units: TempUnit
): string | null {
  if (typeof meters !== 'number' || isNaN(meters) || meters <= 0 || meters >= 8000) {
    return null;
  }

  if (units === 'C') {
    var km = meters / 1000;
    return '能見度降低 ' + (km < 2 ? km.toFixed(1) : String(Math.round(km))) + ' 公里';
  }

  var mi = meters / 1609.34;
  return '能見度降低 ' + (mi < 2 ? mi.toFixed(1) : String(Math.round(mi))) + ' 英里';
}

export function formatConditionsSummary(
  weather: CityWeather,
  units: TempUnit
): string | null {
  if (typeof weather.usAqi === 'number' && !isNaN(weather.usAqi)) {
    if (weather.usAqi >= 151) return '空氣品質不佳';
    if (weather.usAqi >= 101) return '敏感族群請留意空氣品質';
  }

  if (weather.isDay) {
    var lowVis = formatLowVisibility(weather.visibilityM, units);
    if (lowVis) return lowVis;

    if (typeof weather.uvIndex === 'number' && !isNaN(weather.uvIndex)) {
      if (weather.uvIndex >= 8) return '紫外線極高，請做好防曬';
      if (weather.uvIndex >= 6) return '紫外線偏高，注意防曬';
    }
  }

  if (weather.windKmh >= 45) {
    return '強風 · ' + formatWind(weather.windKmh, units);
  }

  if (weather.windKmh >= 30) {
    return '風勢較強 · ' + formatWind(weather.windKmh, units);
  }

  if (
    typeof weather.dewPointC === 'number' &&
    !isNaN(weather.dewPointC) &&
    weather.dewPointC >= 18.5
  ) {
    return '天氣悶熱潮濕';
  }

  if (
    typeof weather.humidity === 'number' &&
    weather.humidity > 0 &&
    weather.humidity <= 25
  ) {
    return '空氣乾燥';
  }

  return null;
}

export interface DailyStat {
  label: string;
  value: string;
}

export function formatDailySummary(
  precipSumMm: number | undefined,
  sunshineSeconds: number | undefined,
  units: TempUnit
): DailyStat | null {
  if (typeof precipSumMm === 'number' && precipSumMm >= 0.5) {
    if (units === 'C') {
      var mmStr = precipSumMm < 10
        ? precipSumMm.toFixed(1)
        : String(Math.round(precipSumMm));

      return { label: '降雨量', value: mmStr + ' 毫米' };
    }

    var inches = precipSumMm / 25.4;
    var inStr = inches < 1 ? inches.toFixed(2) : inches.toFixed(1);
    return { label: '降雨量', value: inStr + ' 英吋' };
  }

  if (typeof sunshineSeconds === 'number' && sunshineSeconds >= 0) {
    var hrs = Math.round((sunshineSeconds / 3600) * 2) / 2;
    var hrStr = hrs % 1 === 0 ? String(hrs) : hrs.toFixed(1);
    return { label: '日照時間', value: hrStr + ' 小時' };
  }

  return null;
}

function chineseWeekday(date: string): string {
  var parts = date.split('-');
  var year = Number(parts[0]);
  var month = Number(parts[1]);
  var day = Number(parts[2]);

  var weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return '星期' + ['日', '一', '二', '三', '四', '五', '六'][weekday];
}

export function formatWeekOutlook(
  daily: DailyForecast[],
  units: TempUnit
): string | null {
  if (!daily || daily.length < 2) return null;

  var ahead = daily.slice(1);

  function dayName(idx: number): string {
    return idx === 0 ? '明天' : chineseWeekday(ahead[idx].date);
  }

  for (var i = 0; i < ahead.length; i++) {
    if (ahead[i].precipProbMax >= 50) {
      var end = i;

      while (
        end + 1 < ahead.length &&
        ahead[end + 1].precipProbMax >= 50
      ) {
        end++;
      }

      var kind = describeWMO(ahead[i].weatherCode).kind;
      var noun =
        kind === 'snow' ? '降雪' :
        kind === 'storm' ? '雷雨' : '降雨';

      var when = end > i
        ? dayName(i) + '至' + dayName(end)
        : dayName(i);

      if (i === 0 && end > i) when = '從明天開始';

      return when + '可能有' + noun;
    }
  }

  var todayHigh = daily[0].highC;
  var warmIdx = 0;
  var coolIdx = 0;

  for (var j = 1; j < ahead.length; j++) {
    if (ahead[j].highC > ahead[warmIdx].highC) warmIdx = j;
    if (ahead[j].highC < ahead[coolIdx].highC) coolIdx = j;
  }

  var warmDelta = ahead[warmIdx].highC - todayHigh;
  var coolDelta = todayHigh - ahead[coolIdx].highC;

  if (warmDelta >= 5 && warmDelta >= coolDelta) {
    return '氣溫回升，' + dayName(warmIdx) + '最高溫達 ' +
      formatTemp(ahead[warmIdx].highC, units);
  }

  if (coolDelta >= 5) {
    return '氣溫下降，' + dayName(coolIdx) + '最高溫僅 ' +
      formatTemp(ahead[coolIdx].highC, units);
  }

  var allDry = true;

  for (var k = 0; k < ahead.length; k++) {
    if (ahead[k].precipProbMax >= 20) allDry = false;
  }

  if (allDry) {
    return '未來天氣乾燥，降雨機率低';
  }

  return null;
}

export interface RatingDescriptor {
  label: string;
  color: string;
}

export function describeDewPoint(dewPointC: number): RatingDescriptor {
  if (dewPointC < 10) return { label: '涼爽乾燥', color: '#60a5fa' };
  if (dewPointC < 15.5) return { label: '舒適', color: '#4ade80' };
  if (dewPointC < 18.5) return { label: '溫和', color: '#a3e635' };
  if (dewPointC < 21) return { label: '潮濕', color: '#facc15' };
  return { label: '悶熱潮濕', color: '#fb923c' };
}

export function describePM25(pm25: number): RatingDescriptor {
  if (pm25 <= 9) return { label: '良好', color: '#4ade80' };
  if (pm25 <= 35.4) return { label: '普通', color: '#facc15' };
  if (pm25 <= 55.4) return { label: '敏感族群注意', color: '#fb923c' };
  if (pm25 <= 125.4) return { label: '不健康', color: '#f87171' };
  if (pm25 <= 225.4) return { label: '非常不健康', color: '#c084fc' };
  return { label: '危害', color: '#f43f5e' };
}

export function describeAQI(aqi: number): RatingDescriptor {
  if (aqi <= 50) return { label: '良好', color: '#4ade80' };
  if (aqi <= 100) return { label: '普通', color: '#facc15' };
  if (aqi <= 150) return { label: '對敏感族群不健康', color: '#fb923c' };
  if (aqi <= 200) return { label: '不健康', color: '#f87171' };
  if (aqi <= 300) return { label: '非常不健康', color: '#c084fc' };
  return { label: '危害', color: '#f43f5e' };
}

export function describeUV(uv: number): RatingDescriptor {
  if (uv < 3) return { label: '低量級', color: '#4ade80' };
  if (uv < 6) return { label: '中量級', color: '#facc15' };
  if (uv < 8) return { label: '高量級', color: '#fb923c' };
  if (uv < 11) return { label: '過量級', color: '#f87171' };
  return { label: '危險級', color: '#c084fc' };
}
