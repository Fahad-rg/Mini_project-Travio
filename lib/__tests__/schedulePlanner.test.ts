import curatedData from '@/data/curatedDestinations.json';
import placesData from '@/data/places.json';
import { arrangeSelectedStops, tryArrangeWithTimeCap } from '@/lib/schedulePlanner';
import { Place, Preferences } from '@/types';

const mysuruPlaces = placesData as Place[];
const curatedPlaces = (curatedData as { places: Place[] }).places;

describe('Smart Time-Window & Nearest-Neighbour Schedule Planner', () => {
  const basePrefs: Preferences = {
    city: 'Mysuru',
    budget: 3000,
    days: 1,
    interests: ['historical', 'nature', 'religious'],
    travelMode: 'auto',
    dayStart: '08:00',
    dayEnd: '19:00',
    foodPerDay: 300,
  };

  it('schedules early-open nearby places from 08:00 before 10:00 openings like Mysore Palace', () => {
    const stops = arrangeSelectedStops(
      ['mysore-palace', 'chamundi-hill', 'nandi-statue'],
      mysuruPlaces,
      basePrefs
    );

    expect(stops).toHaveLength(3);
    // Chamundi Hill & Nandi Statue open at 06:00 and are right next to each other;
    // Mysore Palace opens at 10:00 so it should be placed after the 08:00–10:00 window.
    expect(stops[2].placeId).toBe('mysore-palace');
    expect(['chamundi-hill', 'nandi-statue']).toContain(stops[0].placeId);
    expect(['chamundi-hill', 'nandi-statue']).toContain(stops[1].placeId);
  });

  it('distributes stops cleanly across multiple days when trip length > 1', () => {
    const multiDayPrefs: Preferences = {
      ...basePrefs,
      days: 2,
      dayStart: '09:00',
      dayEnd: '14:00', // 5 hours per day forces spillover to Day 2
    };

    const stops = arrangeSelectedStops(
      [
        'mysore-palace',
        'chamundi-hill',
        'mysore-zoo',
        'brindavan-gardens',
        'st-philomenas-church',
      ],
      mysuruPlaces,
      multiDayPrefs
    );

    expect(stops).toHaveLength(5);
    expect(stops.some((s) => s.day === 1)).toBe(true);
    expect(stops.some((s) => s.day === 2)).toBe(true);
  });

  it('preserves all selected places even if total duration exceeds dayEnd', () => {
    const shortPrefs: Preferences = {
      ...basePrefs,
      days: 1,
      dayStart: '08:00',
      dayEnd: '11:00',
    };

    const stops = arrangeSelectedStops(
      ['mysore-palace', 'chamundi-hill', 'mysore-zoo', 'brindavan-gardens'],
      mysuruPlaces,
      shortPrefs
    );

    expect(stops).toHaveLength(4);
  });

  it('caps each day at a comfortable pace instead of cramming 7+ stops into Day 1', () => {
    const mangaluruIds = curatedPlaces
      .filter((p) => p.city === 'Mangaluru')
      .slice(0, 12)
      .map((p) => p.id);

    const mangaluruPrefs: Preferences = {
      ...basePrefs,
      city: 'Mangaluru',
      days: 3,
      dayStart: '09:00',
      dayEnd: '19:00',
    };

    const stops = arrangeSelectedStops(mangaluruIds, curatedPlaces, mangaluruPrefs);
    expect(stops).toHaveLength(12);

    const day1Count = stops.filter((s) => s.day === 1).length;
    const day2Count = stops.filter((s) => s.day === 2).length;
    const day3Count = stops.filter((s) => s.day === 3).length;

    expect(day1Count).toBeLessThanOrEqual(4);
    expect(day2Count).toBeLessThanOrEqual(4);
    expect(day3Count).toBeLessThanOrEqual(4);
    expect(day1Count + day2Count + day3Count).toBe(12);
  });

  it('divides a few selected places evenly across all available trip days', () => {
    const threeDayPrefs: Preferences = {
      ...basePrefs,
      days: 3,
      dayStart: '09:00',
      dayEnd: '19:00',
    };

    const threeStops = arrangeSelectedStops(
      ['mysore-palace', 'chamundi-hill', 'mysore-zoo'],
      mysuruPlaces,
      threeDayPrefs
    );
    expect(threeStops.filter((s) => s.day === 1)).toHaveLength(1);
    expect(threeStops.filter((s) => s.day === 2)).toHaveLength(1);
    expect(threeStops.filter((s) => s.day === 3)).toHaveLength(1);

    const fiveStops = arrangeSelectedStops(
      ['mysore-palace', 'chamundi-hill', 'mysore-zoo', 'brindavan-gardens', 'st-philomenas-church'],
      mysuruPlaces,
      threeDayPrefs
    );
    expect(fiveStops.filter((s) => s.day === 1)).toHaveLength(2);
    expect(fiveStops.filter((s) => s.day === 2)).toHaveLength(2);
    expect(fiveStops.filter((s) => s.day === 3)).toHaveLength(1);
  });

  it('arranges open stops strictly nearest-first from the city center and each previous stop', () => {
    const oneDayOpenPrefs: Preferences = {
      ...basePrefs,
      days: 1,
      dayStart: '10:00',
      dayEnd: '19:00',
    };

    // Mysore Palace is at the center; Brindavan Gardens is ~19km away
    const stops = arrangeSelectedStops(
      ['brindavan-gardens', 'mysore-palace', 'devaraja-market'],
      mysuruPlaces,
      oneDayOpenPrefs
    );

    expect(stops).toHaveLength(3);
    expect(stops[2].placeId).toBe('brindavan-gardens');
  });

  it('stops adding places once daily time window and opening/closing hours are full', () => {
    const bengaluruIds = curatedPlaces
      .filter((p) => p.city === 'Bengaluru')
      .map((p) => p.id);

    const oneDayPrefs: Preferences = {
      ...basePrefs,
      city: 'Bengaluru',
      days: 1,
      dayStart: '09:00',
      dayEnd: '19:00',
    };

    // Attempting to add all 15 Bengaluru places into 1 day must be rejected
    const allResult = tryArrangeWithTimeCap(bengaluruIds, curatedPlaces, oneDayPrefs);
    expect(allResult.fitted).toBe(false);
    expect(allResult.unscheduledIds.length).toBeGreaterThan(0);
    expect(allResult.reason).toContain('1-day schedule');

    // A realistic 3-stop day fits cleanly
    const feasibleResult = tryArrangeWithTimeCap(
      bengaluruIds.slice(0, 3),
      curatedPlaces,
      oneDayPrefs
    );
    expect(feasibleResult.fitted).toBe(true);
    expect(feasibleResult.stops).toHaveLength(3);
  });
});
