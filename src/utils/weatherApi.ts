// Google Maps Platform Weather API client (currentConditions + daily forecast)
// Docs: https://developers.google.com/maps/documentation/weather/overview?utm_campaign=gmp_mcp_codeassist_v1_aistudio

export type WeatherUnitsSystem = 'METRIC' | 'IMPERIAL';

export interface WeatherConditionSummary {
  type: string;
  description: string;
  iconBaseUri: string;
}

export interface CurrentWeatherData {
  currentTime: string;
  timeZoneId: string;
  isDaytime: boolean;
  condition: WeatherConditionSummary;
  temperature: number;
  feelsLikeTemperature: number | null;
  unit: 'CELSIUS' | 'FAHRENHEIT';
  relativeHumidity: number | null;
  windSpeed: number | null;
  windUnit: string;
  precipitationPercent: number | null;
}

export interface DailyForecastItem {
  dateKey: string;
  year: number;
  month: number;
  day: number;
  condition: WeatherConditionSummary;
  maxTemperature: number;
  minTemperature: number;
  precipitationPercent: number | null;
}

export interface WeatherBundle {
  latitude: number;
  longitude: number;
  unitsSystem: WeatherUnitsSystem;
  locationLabel: string;
  current: CurrentWeatherData;
  forecast: DailyForecastItem[];
  fetchedAt: number;
}

const WEATHER_CURRENT_URL = 'https://weather.googleapis.com/v1/currentConditions:lookup';
const WEATHER_DAILY_URL = 'https://weather.googleapis.com/v1/forecast/days:lookup';
const SOLUTION_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

function dispatchQuotaExceeded(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

function getMapsApiKey(): string {
  return (import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim();
}

export function formatTimeZoneLocation(timeZoneId?: string): string {
  if (!timeZoneId) return 'Local Weather';
  const parts = timeZoneId.split('/');
  const city = parts[parts.length - 1] ?? timeZoneId;
  return city.replace(/_/g, ' ');
}

export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}° ${latDir}, ${Math.abs(lng).toFixed(2)}° ${lngDir}`;
}

async function fetchWeatherEndpoint<T>(
  baseUrl: string,
  params: Record<string, string>,
  signal?: AbortSignal
): Promise<T> {
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    throw new Error('Google Maps API key is not configured in this environment.');
  }

  const url = new URL(baseUrl);
  url.searchParams.set('key', apiKey);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      'X-Goog-Maps-Solution-ID': SOLUTION_ATTRIBUTION_ID,
    },
    signal,
  });

  if (response.status === 429) {
    dispatchQuotaExceeded();
    throw new Error('Weather API quota reached. Please try again later.');
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Weather service returned an invalid response (${response.status}).`);
  }

  const maybeError = (payload as { error?: { status?: string; message?: string } })?.error;
  if (maybeError?.status === 'RESOURCE_EXHAUSTED') {
    dispatchQuotaExceeded();
    throw new Error('Weather API quota reached. Please try again later.');
  }

  if (!response.ok) {
    throw new Error(maybeError?.message || `Unable to load weather data (${response.status}).`);
  }

  return payload as T;
}

interface RawCurrentConditionsResponse {
  currentTime?: string;
  timeZone?: { id?: string };
  isDaytime?: boolean;
  weatherCondition?: {
    type?: string;
    iconBaseUri?: string;
    description?: { text?: string };
  };
  temperature?: { degrees?: number; unit?: 'CELSIUS' | 'FAHRENHEIT' };
  feelsLikeTemperature?: { degrees?: number };
  relativeHumidity?: number;
  wind?: {
    speed?: { value?: number; unit?: string };
  };
  precipitation?: {
    probability?: { percent?: number };
  };
}

interface RawForecastDay {
  displayDate?: { year?: number; month?: number; day?: number };
  daytimeForecast?: {
    weatherCondition?: {
      type?: string;
      iconBaseUri?: string;
      description?: { text?: string };
    };
    precipitation?: {
      probability?: { percent?: number };
    };
  };
  maxTemperature?: { degrees?: number };
  minTemperature?: { degrees?: number };
}

interface RawDailyForecastResponse {
  forecastDays?: RawForecastDay[];
  timeZone?: { id?: string };
}

export async function fetchLocalWeather(
  latitude: number,
  longitude: number,
  unitsSystem: WeatherUnitsSystem,
  signal?: AbortSignal
): Promise<WeatherBundle> {
  const [currentRaw, dailyRaw] = await Promise.all([
    fetchWeatherEndpoint<RawCurrentConditionsResponse>(
      WEATHER_CURRENT_URL,
      {
        'location.latitude': latitude.toFixed(5),
        'location.longitude': longitude.toFixed(5),
        unitsSystem,
      },
      signal
    ),
    fetchWeatherEndpoint<RawDailyForecastResponse>(
      WEATHER_DAILY_URL,
      {
        'location.latitude': latitude.toFixed(5),
        'location.longitude': longitude.toFixed(5),
        days: '3',
        pageSize: '3',
        unitsSystem,
      },
      signal
    ),
  ]);

  if (typeof currentRaw?.temperature?.degrees !== 'number') {
    throw new Error('Weather data is unavailable for these coordinates.');
  }

  const timeZoneId = currentRaw.timeZone?.id || dailyRaw.timeZone?.id || '';
  const unit =
    currentRaw.temperature.unit ?? (unitsSystem === 'IMPERIAL' ? 'FAHRENHEIT' : 'CELSIUS');

  const windUnitRaw = currentRaw.wind?.speed?.unit;
  const windUnit =
    windUnitRaw === 'MILES_PER_HOUR' || unitsSystem === 'IMPERIAL' ? 'mph' : 'km/h';

  const current: CurrentWeatherData = {
    currentTime: currentRaw.currentTime ?? new Date().toISOString(),
    timeZoneId,
    isDaytime: currentRaw.isDaytime ?? true,
    condition: {
      type: currentRaw.weatherCondition?.type ?? 'CLEAR',
      description: currentRaw.weatherCondition?.description?.text ?? 'Clear',
      iconBaseUri: currentRaw.weatherCondition?.iconBaseUri ?? '',
    },
    temperature: currentRaw.temperature.degrees,
    feelsLikeTemperature:
      typeof currentRaw.feelsLikeTemperature?.degrees === 'number'
        ? currentRaw.feelsLikeTemperature.degrees
        : null,
    unit,
    relativeHumidity:
      typeof currentRaw.relativeHumidity === 'number' ? currentRaw.relativeHumidity : null,
    windSpeed:
      typeof currentRaw.wind?.speed?.value === 'number' ? currentRaw.wind.speed.value : null,
    windUnit,
    precipitationPercent:
      typeof currentRaw.precipitation?.probability?.percent === 'number'
        ? currentRaw.precipitation.probability.percent
        : null,
  };

  const rawDays = Array.isArray(dailyRaw?.forecastDays) ? dailyRaw.forecastDays.slice(0, 3) : [];
  const forecast: DailyForecastItem[] = rawDays
    .filter(
      (day): day is RawForecastDay =>
        Boolean(day?.displayDate?.year && day?.displayDate?.month && day?.displayDate?.day) &&
        typeof day?.maxTemperature?.degrees === 'number' &&
        typeof day?.minTemperature?.degrees === 'number'
    )
    .map((day) => {
      const year = day.displayDate!.year!;
      const month = day.displayDate!.month!;
      const dayNum = day.displayDate!.day!;
      const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      return {
        dateKey,
        year,
        month,
        day: dayNum,
        condition: {
          type: day.daytimeForecast?.weatherCondition?.type ?? 'CLEAR',
          description: day.daytimeForecast?.weatherCondition?.description?.text ?? 'Clear',
          iconBaseUri: day.daytimeForecast?.weatherCondition?.iconBaseUri ?? '',
        },
        maxTemperature: day.maxTemperature!.degrees!,
        minTemperature: day.minTemperature!.degrees!,
        precipitationPercent:
          typeof day.daytimeForecast?.precipitation?.probability?.percent === 'number'
            ? day.daytimeForecast.precipitation.probability.percent
            : null,
      };
    });

  return {
    latitude,
    longitude,
    unitsSystem,
    locationLabel: formatTimeZoneLocation(timeZoneId),
    current,
    forecast,
    fetchedAt: Date.now(),
  };
}
