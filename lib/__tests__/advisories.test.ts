import {
  buildTripAdvisories,
  clearHolidayCache,
  fetchIndianPublicHolidays,
} from '@/lib/advisories';
import { DayWeather, Place, Preferences, Stop } from '@/types';

describe('Live Holidays, Closures & Emergency Advisories', () => {
  const basePrefs: Preferences = {
    city: 'Mangaluru',
    budget: 3000,
    days: 2,
    startDate: '2026-10-02', // Gandhi Jayanti (Friday)
    interests: ['historical', 'nature'],
    travelMode: 'own_vehicle',
    dayStart: '09:00',
    dayEnd: '19:00',
    foodPerDay: 300,
  };

  const samplePlace: Place = {
    id: 'bejai-museum',
    name: 'Bejai Museum',
    city: 'Mangaluru',
    category: 'museum',
    lat: 12.885,
    lng: 74.842,
    entryFee: 20,
    avgVisitMins: 75,
    rating: 4.3,
    openTime: '09:30',
    closeTime: '17:30',
    description: 'Local museum.',
    closedDays: [5], // Closed Fridays (Oct 2, 2026 is Friday)
    popularity: 80,
  };

  beforeEach(() => {
    clearHolidayCache();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('fetches live Indian holidays and falls back cleanly when offline', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [
        { date: '2026-10-20', localName: 'Vijayadashami', name: 'Dussehra' },
      ],
    } as unknown as Response);

    const liveHolidays = await fetchIndianPublicHolidays(2026);
    expect(liveHolidays.some((h) => h.date === '2026-10-20')).toBe(true);
    expect(liveHolidays.some((h) => h.date === '2026-10-02')).toBe(true);

    clearHolidayCache();
    jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Offline'));
    const fallback = await fetchIndianPublicHolidays(2026);
    expect(fallback.some((h) => h.date === '2026-08-15')).toBe(true);
  });

  it('flags public holidays, weekly closedDays, and severe weather emergencies', () => {
    const stops: Stop[] = [{ placeId: samplePlace.id, day: 1, order: 0 }];
    const placesMap = new Map<string, Place>([[samplePlace.id, samplePlace]]);
    const weatherByDay: Record<number, DayWeather> = {
      1: {
        day: 1,
        date: '2026-10-02',
        maxTemp: 29,
        minTemp: 23,
        precipitationProbability: 90,
        weatherCode: 95,
        weatherCondition: 'Thunderstorm',
        iconName: 'thunderstorm',
      },
    };

    const advisories = buildTripAdvisories({
      stops,
      placesMap,
      preferences: basePrefs,
      weatherByDay,
    });

    expect(advisories.some((a) => a.title.includes('Public Holiday'))).toBe(true);
    expect(advisories.some((a) => a.severity === 'emergency')).toBe(true);
    expect(advisories.some((a) => a.title.includes('may be closed'))).toBe(true);
  });
});
