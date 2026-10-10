import {
  clearWeatherCache,
  fetchCityWeather,
  interpretWeatherCode,
} from '@/lib/weather';

describe('Weather API Client (lib/weather.ts)', () => {
  beforeEach(() => {
    clearWeatherCache();
    jest.restoreAllMocks();
  });

  test('interpretWeatherCode correctly maps WMO codes', () => {
    expect(interpretWeatherCode(0)).toEqual({
      condition: 'Clear Sky',
      icon: 'sunny',
    });
    expect(interpretWeatherCode(2)).toEqual({
      condition: 'Mainly Clear',
      icon: 'partly-sunny',
    });
    expect(interpretWeatherCode(61)).toEqual({
      condition: 'Rain',
      icon: 'rainy',
    });
    expect(interpretWeatherCode(95)).toEqual({
      condition: 'Thunderstorm',
      icon: 'thunderstorm',
    });
  });

  test('fetchCityWeather parses Open-Meteo response and caches result', async () => {
    const mockPayload = {
      daily: {
        time: ['2026-10-11', '2026-10-12'],
        weather_code: [0, 63],
        temperature_2m_max: [29.2, 24.1],
        temperature_2m_min: [19.4, 18.0],
        precipitation_probability_max: [10, 85],
      },
    };

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockPayload,
    } as Response);

    const weather = await fetchCityWeather('Mysuru', 2);

    expect(weather[1]).toBeDefined();
    expect(weather[1].maxTemp).toBe(29);
    expect(weather[1].precipitationProbability).toBe(10);
    expect(weather[1].weatherCondition).toBe('Clear Sky');

    expect(weather[2]).toBeDefined();
    expect(weather[2].precipitationProbability).toBe(85);
    expect(weather[2].weatherCondition).toBe('Rain');

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);

    // Second call should hit in-memory cache
    const cached = await fetchCityWeather('Mysuru', 2);
    expect(cached).toEqual(weather);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  test('fetchCityWeather fails silently and returns empty object on network failure', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('Network timeout'));

    const weather = await fetchCityWeather('Mysuru', 2);
    expect(weather).toEqual({});
  });
});
