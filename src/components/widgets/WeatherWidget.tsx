import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Crosshair,
  Droplets,
  MapPinOff,
  Moon,
  RefreshCw,
  Sun,
  Wind,
} from 'lucide-react';
import {
  fetchLocalWeather,
  formatCoordinates,
  type WeatherBundle,
  type WeatherUnitsSystem,
} from '../../utils/weatherApi';

interface WeatherWidgetProps {
  isDark: boolean;
}

const UNIT_PREF_KEY = 'lifeos_weather_unit_v1';

function readUnitPreference(): WeatherUnitsSystem {
  try {
    const saved = localStorage.getItem(UNIT_PREF_KEY);
    return saved === 'IMPERIAL' ? 'IMPERIAL' : 'METRIC';
  } catch {
    return 'METRIC';
  }
}

function formatForecastDayLabel(year: number, month: number, day: number, index: number): string {
  if (index === 0) return 'Today';
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date);
}

interface WeatherConditionIconProps {
  iconBaseUri: string;
  conditionType: string;
  description: string;
  isDark: boolean;
  isDaytime?: boolean;
  sizeClass?: string;
}

function FallbackConditionSvg({
  conditionType,
  isDaytime = true,
  className,
}: {
  conditionType: string;
  isDaytime?: boolean;
  className: string;
}) {
  const type = conditionType.toUpperCase();
  if (type.includes('THUNDER') || type.includes('STORM')) {
    return <CloudLightning className={className} style={{ color: 'var(--los-accent)' }} aria-hidden="true" />;
  }
  if (type.includes('SNOW') || type.includes('SLEET') || type.includes('ICE') || type.includes('HAIL')) {
    return <CloudSnow className={className} style={{ color: 'var(--los-accent)' }} aria-hidden="true" />;
  }
  if (type.includes('DRIZZLE') || type.includes('LIGHT_RAIN')) {
    return <CloudDrizzle className={className} style={{ color: 'var(--los-accent)' }} aria-hidden="true" />;
  }
  if (type.includes('RAIN') || type.includes('SHOWER')) {
    return <CloudRain className={className} style={{ color: 'var(--los-accent)' }} aria-hidden="true" />;
  }
  if (type.includes('FOG') || type.includes('MIST') || type.includes('HAZE')) {
    return <CloudFog className={className} style={{ color: 'var(--los-text-muted)' }} aria-hidden="true" />;
  }
  if (type.includes('WIND')) {
    return <Wind className={className} style={{ color: 'var(--los-text-muted)' }} aria-hidden="true" />;
  }
  if (type.includes('PARTLY') || type.includes('MOSTLY_CLEAR')) {
    return <CloudSun className={className} style={{ color: 'var(--los-accent)' }} aria-hidden="true" />;
  }
  if (type.includes('CLOUD') || type.includes('OVERCAST')) {
    return <Cloud className={className} style={{ color: 'var(--los-text-muted)' }} aria-hidden="true" />;
  }
  if (!isDaytime) {
    return <Moon className={className} style={{ color: 'var(--los-accent)' }} aria-hidden="true" />;
  }
  return <Sun className={className} style={{ color: 'var(--los-accent)' }} aria-hidden="true" />;
}

function WeatherConditionIcon({
  iconBaseUri,
  conditionType,
  description,
  isDark,
  isDaytime = true,
  sizeClass = 'w-10 h-10',
}: WeatherConditionIconProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [iconBaseUri, isDark]);

  if (!iconBaseUri || imgFailed) {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 ${sizeClass}`}>
        <FallbackConditionSvg
          conditionType={conditionType}
          isDaytime={isDaytime}
          className="w-full h-full"
        />
      </span>
    );
  }

  const src = `${iconBaseUri}${isDark ? '_dark' : ''}.svg`;
  return (
    <img
      src={src}
      alt={description}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${sizeClass} object-contain shrink-0 select-none`}
    />
  );
}

export function WeatherWidget({ isDark }: WeatherWidgetProps) {
  const [units, setUnits] = useState<WeatherUnitsSystem>(readUnitPreference);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [weather, setWeather] = useState<WeatherBundle | null>(null);
  const [locating, setLocating] = useState<boolean>(true);
  const [loadingWeather, setLoadingWeather] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const [showManualCoords, setShowManualCoords] = useState(false);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const loadWeatherForCoords = useCallback(
    async (lat: number, lng: number, unitsSystem: WeatherUnitsSystem) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoadingWeather(true);
      setApiError(null);
      try {
        const bundle = await fetchLocalWeather(lat, lng, unitsSystem, controller.signal);
        if (controller.signal.aborted) return;
        setWeather(bundle);
      } catch (err) {
        if (controller.signal.aborted) return;
        setApiError(err instanceof Error ? err.message : 'Unable to load local weather.');
      } finally {
        if (!controller.signal.aborted) {
          setLoadingWeather(false);
        }
      }
    },
    []
  );

  const requestBrowserLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocating(false);
      setLocationError('Browser geolocation is unavailable in this environment.');
      return;
    }

    setLocating(true);
    setLocationError(null);
    setApiError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setCoords(nextCoords);
        setLocating(false);
        setLocationError(null);
        setShowManualCoords(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError('Location permission was declined. Allow access or enter coordinates below.');
        } else if (err.code === err.TIMEOUT) {
          setLocationError('Location lookup timed out. Retry or enter coordinates below.');
        } else {
          setLocationError('Unable to determine your browser location right now.');
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  }, []);

  // Request browser location once on mount
  useEffect(() => {
    requestBrowserLocation();
    return () => {
      abortRef.current?.abort();
    };
  }, [requestBrowserLocation]);

  // Fetch live weather whenever coordinates or measurement units change
  useEffect(() => {
    if (!coords) return;
    loadWeatherForCoords(coords.lat, coords.lng, units);
  }, [coords, units, loadWeatherForCoords]);

  const handleChangeUnits = (nextUnits: WeatherUnitsSystem) => {
    if (nextUnits === units) return;
    setUnits(nextUnits);
    try {
      localStorage.setItem(UNIT_PREF_KEY, nextUnits);
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLat = Number.parseFloat(manualLat);
    const parsedLng = Number.parseFloat(manualLng);
    if (
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      setManualError('Enter valid latitude (-90 to 90) and longitude (-180 to 180).');
      return;
    }
    setManualError(null);
    setLocationError(null);
    setCoords({ lat: parsedLat, lng: parsedLng });
    setShowManualCoords(false);
  };

  const isBusy = locating || (loadingWeather && !weather);
  const tempUnitSymbol = units === 'IMPERIAL' ? '°F' : '°C';

  return (
    <div className="flex flex-col justify-between gap-5 h-full">
      {isBusy ? (
        <div className="space-y-5 py-1" aria-busy="true" aria-label="Loading local weather">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className="w-11 h-11 rounded-md animate-pulse shrink-0"
                style={{ backgroundColor: 'var(--los-surface-muted)' }}
              />
              <div className="space-y-2">
                <div
                  className="h-9 w-24 rounded animate-pulse"
                  style={{ backgroundColor: 'var(--los-surface-muted)' }}
                />
                <div
                  className="h-3.5 w-36 rounded animate-pulse"
                  style={{ backgroundColor: 'var(--los-surface-muted)' }}
                />
              </div>
            </div>
            <div
              className="h-7 w-16 rounded animate-pulse"
              style={{ backgroundColor: 'var(--los-surface-muted)' }}
            />
          </div>

          <div
            className="pt-4 border-t grid grid-cols-3 gap-3"
            style={{ borderColor: 'var(--los-border)' }}
          >
            {[0, 1, 2].map((slot) => (
              <div key={slot} className="space-y-2">
                <div
                  className="h-3 w-12 rounded animate-pulse"
                  style={{ backgroundColor: 'var(--los-surface-muted)' }}
                />
                <div
                  className="h-6 w-6 rounded animate-pulse"
                  style={{ backgroundColor: 'var(--los-surface-muted)' }}
                />
                <div
                  className="h-3.5 w-14 rounded animate-pulse"
                  style={{ backgroundColor: 'var(--los-surface-muted)' }}
                />
              </div>
            ))}
          </div>
        </div>
      ) : locationError && !weather ? (
        <div className="py-2 flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <MapPinOff
              className="w-5 h-5 mt-0.5 shrink-0"
              style={{ color: 'var(--los-text-muted)' }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-medium" style={{ color: 'var(--los-text)' }}>
                Browser location needed
              </p>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--los-text-muted)' }}>
                {locationError}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={requestBrowserLocation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--los-accent)',
                color: 'var(--los-accent-fg)',
                borderRadius: 'var(--los-radius-sm)',
              }}
            >
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Use Browser Location</span>
            </button>

            <button
              type="button"
              onClick={() => setShowManualCoords((prev) => !prev)}
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--los-surface-muted)',
                color: 'var(--los-text)',
                borderRadius: 'var(--los-radius-sm)',
              }}
            >
              {showManualCoords ? 'Hide Coordinates' : 'Enter Coordinates'}
            </button>
          </div>

          {showManualCoords && (
            <form onSubmit={handleManualSubmit} className="pt-2 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="any"
                  required
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  placeholder="Latitude"
                  aria-label="Latitude"
                  className="w-full px-2.5 py-1.5 text-xs font-mono-tabular outline-none"
                  style={{
                    backgroundColor: 'var(--los-surface-muted)',
                    color: 'var(--los-text)',
                    border: '1px solid var(--los-border)',
                    borderRadius: 'var(--los-radius-sm)',
                  }}
                />
                <input
                  type="number"
                  step="any"
                  required
                  value={manualLng}
                  onChange={(e) => setManualLng(e.target.value)}
                  placeholder="Longitude"
                  aria-label="Longitude"
                  className="w-full px-2.5 py-1.5 text-xs font-mono-tabular outline-none"
                  style={{
                    backgroundColor: 'var(--los-surface-muted)',
                    color: 'var(--los-text)',
                    border: '1px solid var(--los-border)',
                    borderRadius: 'var(--los-radius-sm)',
                  }}
                />
              </div>
              {manualError && (
                <p className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                  {manualError}
                </p>
              )}
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: 'var(--los-accent)',
                  color: 'var(--los-accent-fg)',
                  borderRadius: 'var(--los-radius-sm)',
                }}
              >
                Load Forecast
              </button>
            </form>
          )}
        </div>
      ) : apiError && !weather ? (
        <div className="py-3 flex flex-col items-start gap-2.5">
          <p className="text-sm font-medium" style={{ color: 'var(--los-text)' }}>
            Unable to load local weather
          </p>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--los-text-muted)' }}>
            {apiError}
          </p>
          <button
            type="button"
            onClick={() => {
              if (coords) {
                loadWeatherForCoords(coords.lat, coords.lng, units);
              } else {
                requestBrowserLocation();
              }
            }}
            className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--los-accent)',
              color: 'var(--los-accent-fg)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      ) : (
        weather && (
          <div className={`flex flex-col gap-5 transition-opacity ${loadingWeather ? 'opacity-60' : 'opacity-100'}`}>
            {/* Primary Current Conditions Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <WeatherConditionIcon
                  iconBaseUri={weather.current.condition.iconBaseUri}
                  conditionType={weather.current.condition.type}
                  description={weather.current.condition.description}
                  isDark={isDark}
                  isDaytime={weather.current.isDaytime}
                  sizeClass="w-12 h-12"
                />
                <div className="min-w-0">
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className="font-display font-mono-tabular text-4xl font-semibold tracking-tight leading-none"
                      style={{ color: 'var(--los-text)' }}
                    >
                      {Math.round(weather.current.temperature)}°
                    </span>
                    <span className="text-sm font-medium truncate" style={{ color: 'var(--los-text)' }}>
                      {weather.current.condition.description}
                    </span>
                  </div>

                  <div
                    className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono-tabular"
                    style={{ color: 'var(--los-text-muted)' }}
                  >
                    {weather.current.feelsLikeTemperature !== null && (
                      <span>Feels {Math.round(weather.current.feelsLikeTemperature)}°</span>
                    )}
                    {weather.current.relativeHumidity !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Humidity {weather.current.relativeHumidity}%</span>
                      </>
                    )}
                    {weather.current.windSpeed !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          Wind {Math.round(weather.current.windSpeed)} {weather.current.windUnit}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Unit Segmented Control */}
              <div
                className="inline-flex items-center p-0.5 shrink-0"
                role="group"
                aria-label="Temperature unit"
                style={{
                  backgroundColor: 'var(--los-surface-muted)',
                  borderRadius: 'var(--los-radius-sm)',
                }}
              >
                <button
                  type="button"
                  onClick={() => handleChangeUnits('METRIC')}
                  aria-pressed={units === 'METRIC'}
                  className="px-2 py-1 text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap cursor-pointer"
                  style={{
                    borderRadius: 'calc(var(--los-radius-sm) - 1px)',
                    backgroundColor: units === 'METRIC' ? 'var(--los-surface)' : 'transparent',
                    color: units === 'METRIC' ? 'var(--los-text)' : 'var(--los-text-muted)',
                  }}
                >
                  °C
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeUnits('IMPERIAL')}
                  aria-pressed={units === 'IMPERIAL'}
                  className="px-2 py-1 text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap cursor-pointer"
                  style={{
                    borderRadius: 'calc(var(--los-radius-sm) - 1px)',
                    backgroundColor: units === 'IMPERIAL' ? 'var(--los-surface)' : 'transparent',
                    color: units === 'IMPERIAL' ? 'var(--los-text)' : 'var(--los-text-muted)',
                  }}
                >
                  °F
                </button>
              </div>
            </div>

            {/* Minimalist 3-Day Forecast Grid */}
            {weather.forecast.length > 0 && (
              <div
                className="pt-4 border-t grid grid-cols-3 gap-3"
                style={{ borderColor: 'var(--los-border)' }}
              >
                {weather.forecast.map((day, idx) => (
                  <div
                    key={day.dateKey}
                    className={`flex flex-col gap-1.5 min-w-0 ${idx > 0 ? 'pl-3 border-l' : ''}`}
                    style={idx > 0 ? { borderColor: 'var(--los-border)' } : undefined}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-xs font-medium truncate"
                        style={{ color: idx === 0 ? 'var(--los-text)' : 'var(--los-text-muted)' }}
                      >
                        {formatForecastDayLabel(day.year, day.month, day.day, idx)}
                      </span>
                      {day.precipitationPercent !== null && day.precipitationPercent > 0 && (
                        <span
                          className="inline-flex items-center gap-0.5 text-[11px] font-mono-tabular shrink-0"
                          style={{ color: 'var(--los-text-muted)' }}
                          title={`Precipitation chance: ${day.precipitationPercent}%`}
                        >
                          <Droplets className="w-3 h-3" aria-hidden="true" />
                          <span>{day.precipitationPercent}%</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 py-0.5">
                      <WeatherConditionIcon
                        iconBaseUri={day.condition.iconBaseUri}
                        conditionType={day.condition.type}
                        description={day.condition.description}
                        isDark={isDark}
                        sizeClass="w-6 h-6"
                      />
                      <span
                        className="text-xs truncate"
                        style={{ color: 'var(--los-text-muted)' }}
                        title={day.condition.description}
                      >
                        {day.condition.description}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-1.5 font-mono-tabular text-xs">
                      <span className="font-semibold" style={{ color: 'var(--los-text)' }}>
                        {Math.round(day.maxTemperature)}°
                      </span>
                      <span style={{ color: 'var(--los-text-muted)' }}>/</span>
                      <span style={{ color: 'var(--los-text-muted)' }}>
                        {Math.round(day.minTemperature)}°
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {apiError && (
              <p className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                Could not refresh forecast ({tempUnitSymbol}). Showing last reading.
              </p>
            )}
          </div>
        )
      )}

      {/* Minimalist Footer Strip */}
      <div
        className="pt-3 border-t flex items-center justify-between gap-3"
        style={{ borderColor: 'var(--los-border)' }}
      >
        <div
          className="text-xs truncate min-w-0"
          style={{ color: 'var(--los-text-muted)' }}
          title={
            weather
              ? `${weather.locationLabel} (${formatCoordinates(weather.latitude, weather.longitude)})`
              : undefined
          }
        >
          {weather ? (
            <>
              <span className="font-medium" style={{ color: 'var(--los-text)' }}>
                {weather.locationLabel}
              </span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono-tabular">
                {formatCoordinates(weather.latitude, weather.longitude)}
              </span>
            </>
          ) : (
            <span>3-day local forecast</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={requestBrowserLocation}
            disabled={locating}
            aria-label="Update browser location"
            title="Update browser location"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            style={{
              backgroundColor: 'var(--los-surface-muted)',
              color: 'var(--los-text)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Locate</span>
          </button>

          {coords && (
            <button
              type="button"
              onClick={() => loadWeatherForCoords(coords.lat, coords.lng, units)}
              disabled={loadingWeather}
              aria-label="Refresh weather"
              title="Refresh weather"
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: 'var(--los-surface-muted)',
                color: 'var(--los-text)',
                borderRadius: 'var(--los-radius-sm)',
              }}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingWeather ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
