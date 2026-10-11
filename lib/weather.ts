import { CITY_CENTERS } from '@/constants/config';
import { DayWeather } from '@/types';

/**
 * In-memory cache for weather forecasts by city.
 */
const weatherCache = new Map<string, Record<number, DayWeather>>();

/**
 * Clears weather cache (useful for tests).
 */
export function clearWeatherCache(): void {
  weatherCache.clear();
}

/**
 * Maps WMO Weather Interpretation Code to human description and Ionicons glyph name.
 */
export function interpretWeatherCode(code: number): {
  condition: string;
  icon: string;
} {
  switch (code) {
    case 0:
      return { condition: 'Clear Sky', icon: 'sunny' };
    case 1:
    case 2:
      return { condition: 'Mainly Clear', icon: 'partly-sunny' };
    case 3:
      return { condition: 'Overcast', icon: 'cloudy' };
    case 45:
    case 48:
      return { condition: 'Foggy', icon: 'cloudy' };
    case 51:
    case 53:
    case 55:
      return { condition: 'Drizzle', icon: 'rainy' };
    case 61:
    case 63:
    case 65:
      return { condition: 'Rain', icon: 'rainy' };
    case 80:
    case 81:
    case 82:
      return { condition: 'Rain Showers', icon: 'rainy' };
    case 95:
    case 96:
    case 99:
      return { condition: 'Thunderstorm', icon: 'thunderstorm' };
    default:
      return { condition: 'Fair', icon: 'partly-sunny' };
  }
}

/**
 * Fetches daily weather forecast from the free Open-Meteo API for a city.
 * No API key required. Fails silently on error or timeout without interrupting the app.
 *
 * @param city City name
 * @param daysCount Number of days in the itinerary (1..7)
 */
export async function fetchCityWeather(
  city: string,
  daysCount: number = 3,
  forceRefresh: boolean = false,
  customCoords?: { lat: number; lng: number }
): Promise<Record<number, DayWeather>> {
  const cacheKey = `${city.toLowerCase()}_${daysCount}`;
  if (!forceRefresh && weatherCache.has(cacheKey)) {
    return weatherCache.get(cacheKey)!;
  }

  const coords = customCoords ?? CITY_CENTERS[city] ?? { lat: 12.3051, lng: 76.6552 };
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      return {};
    }

    const data = (await response.json()) as {
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_probability_max?: number[];
      };
    };

    if (!data.daily || !data.daily.time) {
      return {};
    }

    const result: Record<number, DayWeather> = {};
    const count = Math.min(daysCount, data.daily.time.length);

    for (let i = 0; i < count; i++) {
      const dayNum = i + 1;
      const code = data.daily.weather_code?.[i] ?? 0;
      const { condition, icon } = interpretWeatherCode(code);

      result[dayNum] = {
        day: dayNum,
        date: data.daily.time[i],
        maxTemp: Math.round(data.daily.temperature_2m_max?.[i] ?? 28),
        minTemp: Math.round(data.daily.temperature_2m_min?.[i] ?? 18),
        precipitationProbability: Math.round(
          data.daily.precipitation_probability_max?.[i] ?? 0
        ),
        weatherCode: code,
        weatherCondition: condition,
        iconName: icon,
      };
    }

    weatherCache.set(cacheKey, result);
    return result;
  } catch (error) {
    clearTimeout(timeoutId);
    // Fail silently on network error or offline
    return {};
  }
}
