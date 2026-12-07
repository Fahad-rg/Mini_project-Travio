import React, { useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { Platform, StyleSheet, View, ViewStyle } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';

import { CITY_CENTERS } from '@/constants/config';
import { getDayColor, useThemeColors } from '@/constants/theme';
import { formatINR } from '@/lib/format';
import { Place, Stop } from '@/types';

export interface TripMapRef {
  focusStop: (placeId: string, day: number) => void;
}

export interface DayRouteSegment {
  day: number;
  color: string;
  geometry: [number, number][];
  isApproximate?: boolean;
}

export interface TripMapProps {
  stops: Stop[];
  places: Place[];
  city: string;
  /** City centre coordinates (used for destinations not in CITY_CENTERS). */
  center?: { lat: number; lng: number };
  selectedDay?: number | null; // null or undefined means 'All Days'
  routeGeometry?: [number, number][]; // [lat, lng] fallback points
  dayRoutes?: DayRouteSegment[]; // Per-day colored route segments
  isApproximateRoute?: boolean;
  activeStopId?: string | null;
  onSelectStop?: (placeId: string, day: number) => void;
  style?: ViewStyle;
}

interface MapMessage {
  type?: string;
  placeId?: string;
  day?: number;
}

const DEFAULT_CENTER = { lat: 12.3051, lng: 76.6552 };

/** Safely embeds JSON inside an inline <script> block. */
function toScriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
}

function parseMapMessage(raw: unknown): MapMessage | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as MapMessage;
    }
  } catch {
    // ignore non-JSON messages
  }
  return null;
}

/**
 * Builds the complete Leaflet + OpenStreetMap HTML page with embedded stops and routes.
 */
function buildLeafletHtml(
  stops: Stop[],
  places: Place[],
  cityCenter: { lat: number; lng: number },
  routeGeometry: [number, number][],
  dayRoutes: DayRouteSegment[],
  isApproximateRoute: boolean
): string {
  const placesMap = new Map<string, Place>(places.map((p) => [p.id, p]));

  const markerData = stops
    .map((s) => {
      const place = placesMap.get(s.placeId);
      if (!place) return null;
      return {
        placeId: s.placeId,
        day: s.day,
        order: s.order,
        name: place.name,
        lat: place.lat,
        lng: place.lng,
        feeLabel: place.entryFee > 0 ? formatINR(place.entryFee) : 'Free',
        durationMins: s.customVisitMins ?? place.avgVisitMins,
        color: getDayColor(s.day),
      };
    })
    .filter((m): m is NonNullable<typeof m> => m !== null);

  const initialPayload = toScriptJson({
    cityCenter,
    markers: markerData,
    route: routeGeometry,
    dayRoutes,
    isApproximate: isApproximateRoute,
  });

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Route Map</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" />
  <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; background-color: #F8FAFC; }
    .leaflet-container { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .custom-map-pin { background: transparent; border: none; }
    .pin-circle {
      width: 32px; height: 32px; border-radius: 50%; color: #FFFFFF; font-size: 13px; font-weight: 700;
      display: flex; align-items: center; justify-content: center; border: 2.5px solid #FFFFFF;
      box-shadow: 0 3px 8px rgba(15, 23, 42, 0.35); transition: transform 0.2s ease;
    }
    .pin-circle:active { transform: scale(1.15); }
    .leaflet-popup-content-wrapper { border-radius: 12px; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.18); border: 1px solid #E2E8F0; }
    .leaflet-popup-content { margin: 10px 14px; line-height: 1.4; }
    .popup-title { font-weight: 700; font-size: 14px; color: #0F172A; margin-bottom: 2px; }
    .popup-sub { font-size: 12px; color: #64748B; margin-bottom: 4px; }
    .popup-meta { font-size: 12px; font-weight: 600; color: #0F766E; }
    .fallback { display:flex; height:100%; align-items:center; justify-content:center; color:#64748B; font-size:14px; padding:24px; text-align:center; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map;
    var markersLayer;
    var routeLayer;
    var markersMap = {};

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, function(c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    function postToHost(data) {
      var msg = JSON.stringify(data);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(msg);
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage(msg, '*');
      }
    }

    function renderMap(data) {
      if (typeof L === 'undefined') {
        document.getElementById('map').innerHTML = '<div class="fallback">Map could not load. Check your internet connection.</div>';
        return;
      }
      if (!map) {
        map = L.map('map', { zoomControl: true, attributionControl: true })
          .setView([data.cityCenter.lat, data.cityCenter.lng], 13);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);
        markersLayer = L.layerGroup().addTo(map);
        routeLayer = L.layerGroup().addTo(map);
      }

      markersLayer.clearLayers();
      routeLayer.clearLayers();
      markersMap = {};
      var boundsPoints = [];

      (data.markers || []).forEach(function(m) {
        var icon = L.divIcon({
          className: 'custom-map-pin',
          html: '<div class="pin-circle" style="background-color: ' + escapeHtml(m.color) + ';">' + (m.order + 1) + '</div>',
          iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -18]
        });
        var marker = L.marker([m.lat, m.lng], { icon: icon, title: m.name });
        marker.bindPopup(
          '<div class="popup-title">' + escapeHtml(m.name) + '</div>' +
          '<div class="popup-sub">Day ' + m.day + ' • Stop ' + (m.order + 1) + '</div>' +
          '<div class="popup-meta">' + escapeHtml(m.feeLabel) + ' • ' + m.durationMins + ' mins</div>'
        );
        marker.on('click', function() {
          postToHost({ type: 'MARKER_TAP', placeId: m.placeId, day: m.day });
        });
        markersLayer.addLayer(marker);
        markersMap[m.placeId + '_' + m.day] = marker;
        boundsPoints.push([m.lat, m.lng]);
      });

      var segments = (data.dayRoutes && data.dayRoutes.length > 0)
        ? data.dayRoutes
        : (data.route && data.route.length >= 2
            ? [{ color: data.isApproximate ? '#64748B' : '#0D7A72', geometry: data.route, isApproximate: data.isApproximate }]
            : []);

      segments.forEach(function(seg) {
        if (!seg.geometry || seg.geometry.length < 2) return;
        // Subtle crisp outline so overlapping day routes remain distinct
        routeLayer.addLayer(L.polyline(seg.geometry, {
          color: '#FFFFFF',
          weight: seg.isApproximate ? 5.5 : 7,
          opacity: 0.55,
          lineJoin: 'round'
        }));
        routeLayer.addLayer(L.polyline(seg.geometry, {
          color: seg.color || '#0D7A72',
          weight: seg.isApproximate ? 3.5 : 4.5,
          opacity: 0.92,
          dashArray: seg.isApproximate ? '8, 8' : null,
          lineJoin: 'round'
        }));
        seg.geometry.forEach(function(pt) { boundsPoints.push(pt); });
      });

      if (boundsPoints.length > 0) {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [52, 52], maxZoom: 15 });
      } else {
        map.setView([data.cityCenter.lat, data.cityCenter.lng], 12);
      }
    }

    window.focusStop = function(placeId, day) {
      var marker = markersMap[placeId + '_' + day];
      if (marker && map) {
        map.flyTo(marker.getLatLng(), 15, { animate: true, duration: 0.7 });
        marker.openPopup();
      }
    };

    // Web host (iframe) -> map messages
    window.addEventListener('message', function(event) {
      try {
        var data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data && data.type === 'FOCUS_STOP') {
          window.focusStop(data.placeId, data.day);
        }
      } catch (e) {}
    });

    renderMap(${initialPayload});
  </script>
</body>
</html>`;
}

export const TripMap = React.forwardRef<TripMapRef, TripMapProps>(
  (
    {
      stops,
      places,
      city,
      center,
      routeGeometry = [],
      dayRoutes = [],
      isApproximateRoute = false,
      activeStopId,
      onSelectStop,
      style,
    },
    ref
  ) => {
    const colors = useThemeColors();
    const webViewRef = useRef<WebView<object>>(null);
    const iframeRef = useRef<HTMLIFrameElement | null>(null);

    const cityCenter = center ?? CITY_CENTERS[city] ?? DEFAULT_CENTER;
    const centerLat = cityCenter.lat;
    const centerLng = cityCenter.lng;

    const htmlContent = useMemo(
      () =>
        buildLeafletHtml(
          stops,
          places,
          { lat: centerLat, lng: centerLng },
          routeGeometry,
          dayRoutes,
          isApproximateRoute
        ),
      [stops, places, centerLat, centerLng, routeGeometry, dayRoutes, isApproximateRoute]
    );

    const sendFocus = (placeId: string, day: number) => {
      if (Platform.OS === 'web') {
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ type: 'FOCUS_STOP', placeId, day }),
          '*'
        );
        return;
      }
      webViewRef.current?.injectJavaScript(
        `window.focusStop && window.focusStop(${JSON.stringify(placeId)}, ${day}); true;`
      );
    };

    useImperativeHandle(ref, () => ({ focusStop: sendFocus }));

    // Focus active stop if changed
    useEffect(() => {
      if (!activeStopId) return;
      const found = stops.find((s) => s.placeId === activeStopId);
      if (found) sendFocus(found.placeId, found.day);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeStopId, stops]);

    const handleData = (raw: unknown) => {
      const data = parseMapMessage(raw);
      if (data?.type === 'MARKER_TAP' && data.placeId && typeof data.day === 'number') {
        onSelectStop?.(data.placeId, data.day);
      }
    };

    // Web: listen for messages posted by the iframe
    useEffect(() => {
      if (Platform.OS !== 'web' || typeof window === 'undefined') return;
      const listener = (event: MessageEvent) => {
        if (iframeRef.current && event.source === iframeRef.current.contentWindow) {
          handleData(event.data);
        }
      };
      window.addEventListener('message', listener);
      return () => window.removeEventListener('message', listener);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [onSelectStop]);

    if (Platform.OS === 'web') {
      return (
        <View style={[styles.container, { backgroundColor: colors.background }, style]}>
          <iframe
            ref={iframeRef}
            srcDoc={htmlContent}
            style={{ width: '100%', height: '100%', border: 'none' }}
            title="Interactive route map"
          />
        </View>
      );
    }

    return (
      <View
        style={[styles.container, { backgroundColor: colors.background }, style]}
        accessibilityLabel="Interactive route map"
      >
        <WebView<object>
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: htmlContent }}
          onMessage={(event: WebViewMessageEvent) => handleData(event.nativeEvent.data)}
          javaScriptEnabled
          domStorageEnabled
          scrollEnabled={false}
          style={styles.webView}
        />
      </View>
    );
  }
);

TripMap.displayName = 'TripMap';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
