import React, { useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { Platform, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';

import { CITY_CENTERS } from '@/constants/config';
import { DAY_COLORS, Radius, Spacing, Typography, useThemeColors } from '@/constants/theme';
import { Place, Stop } from '@/types';

export interface TripMapRef {
  focusStop: (placeId: string, day: number) => void;
}

export interface TripMapProps {
  stops: Stop[];
  places: Place[];
  city: string;
  selectedDay?: number | null; // null or undefined means 'All Days'
  routeGeometry: [number, number][]; // [lat, lng] points for polyline
  isApproximateRoute?: boolean;
  activeStopId?: string | null;
  currencySymbol?: string;
  onSelectStop?: (placeId: string, day: number) => void;
  style?: ViewStyle;
}

/**
 * Builds the complete Leaflet + OpenStreetMap HTML page with embedded stops and routes.
 */
function buildLeafletHtml(
  stops: Stop[],
  places: Place[],
  city: string,
  routeGeometry: [number, number][],
  isApproximateRoute: boolean,
  currencySymbol: string = '₹'
): string {
  const placesMap = new Map<string, Place>(places.map((p) => [p.id, p]));
  const cityCenter = CITY_CENTERS[city] ?? { lat: 12.3051, lng: 76.6552 };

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
        fee: place.entryFee,
        durationMins: s.customVisitMins ?? place.avgVisitMins,
        color: DAY_COLORS[s.day] ?? '#0F766E',
      };
    })
    .filter(Boolean);

  const initialPayload = JSON.stringify({
    cityCenter,
    currencySymbol,
    markers: markerData,
    route: routeGeometry,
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
    html, body, #map {
      height: 100%;
      width: 100%;
      margin: 0;
      padding: 0;
      background-color: #F8FAFC;
    }
    .leaflet-container {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .custom-map-pin {
      background: transparent;
      border: none;
    }
    .pin-circle {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      color: #FFFFFF;
      font-size: 13px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 3px 8px rgba(15, 23, 42, 0.35);
      transition: transform 0.2s ease;
    }
    .pin-circle:active {
      transform: scale(1.15);
    }
    .leaflet-popup-content-wrapper {
      border-radius: 12px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.18);
      border: 1px solid #E2E8F0;
    }
    .leaflet-popup-content {
      margin: 10px 14px;
      line-height: 1.4;
    }
    .popup-title {
      font-weight: 700;
      font-size: 14px;
      color: #0F172A;
      margin-bottom: 2px;
    }
    .popup-sub {
      font-size: 12px;
      color: #64748B;
      margin-bottom: 4px;
    }
    .popup-meta {
      font-size: 12px;
      font-weight: 600;
      color: #0F766E;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map;
    var markersLayer = L.layerGroup();
    var routeLayer = L.layerGroup();
    var markersMap = {};

    function postToReactNative(data) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(data));
      } else if (window.parent && window.parent.postMessage) {
        window.parent.postMessage(JSON.stringify(data), '*');
      }
    }

    function renderMap(data) {
      if (!map) {
        map = L.map('map', {
          zoomControl: true,
          attributionControl: true
        }).setView([data.cityCenter.lat, data.cityCenter.lng], 13);

        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap'
        }).addTo(map);

        markersLayer.addTo(map);
        routeLayer.addTo(map);
      }

      markersLayer.clearLayers();
      routeLayer.clearLayers();
      markersMap = {};

      var boundsPoints = [];

      // Add Stop Markers
      if (data.markers && data.markers.length > 0) {
        data.markers.forEach(function(m) {
          var iconHtml = '<div class="pin-circle" style="background-color: ' + m.color + ';">' + (m.order + 1) + '</div>';
          var customIcon = L.divIcon({
            className: 'custom-map-pin',
            html: iconHtml,
            iconSize: [32, 32],
            iconAnchor: [16, 16],
            popupAnchor: [0, -18]
          });

          var marker = L.marker([m.lat, m.lng], { icon: customIcon });

          var symbol = data.currencySymbol || '₹';
          var popupContent = '<div class="popup-title">' + m.name + '</div>' +
            '<div class="popup-sub">Day ' + m.day + ' • Stop ' + (m.order + 1) + '</div>' +
            '<div class="popup-meta">' + (m.fee > 0 ? symbol + m.fee : 'Free') + ' • ' + m.durationMins + ' mins</div>';

          marker.bindPopup(popupContent);

          marker.on('click', function() {
            postToReactNative({ type: 'MARKER_TAP', placeId: m.placeId, day: m.day });
          });

          markersLayer.addLayer(marker);
          markersMap[m.placeId + '_' + m.day] = marker;
          boundsPoints.push([m.lat, m.lng]);
        });
      }

      // Draw Route Polyline
      if (data.route && data.route.length >= 2) {
        var polylineOptions = {
          color: data.isApproximate ? '#64748B' : '#0F766E',
          weight: data.isApproximate ? 3.5 : 4.5,
          opacity: 0.85,
          dashArray: data.isApproximate ? '8, 8' : null,
          lineJoin: 'round'
        };

        var polyline = L.polyline(data.route, polylineOptions);
        routeLayer.addLayer(polyline);

        data.route.forEach(function(pt) {
          boundsPoints.push(pt);
        });
      }

      // Fit Bounds or Center
      if (boundsPoints.length > 0) {
        var bounds = L.latLngBounds(boundsPoints);
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
      } else {
        map.setView([data.cityCenter.lat, data.cityCenter.lng], 12);
      }
    }

    window.focusStop = function(placeId, day) {
      var key = placeId + '_' + day;
      var marker = markersMap[key];
      if (marker && map) {
        map.flyTo(marker.getLatLng(), 15, { animate: true, duration: 0.7 });
        marker.openPopup();
      }
    };

    window.updateMapData = function(data) {
      renderMap(data);
    };

    // Initial render
    var initialData = ${initialPayload};
    renderMap(initialData);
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
      routeGeometry,
      isApproximateRoute = false,
      activeStopId,
      currencySymbol = '₹',
      onSelectStop,
      style,
    },
    ref
  ) => {
    const colors = useThemeColors();
    const webViewRef = useRef<WebView>(null);

    const htmlContent = useMemo(() => {
      return buildLeafletHtml(
        stops,
        places,
        city,
        routeGeometry,
        isApproximateRoute,
        currencySymbol
      );
    }, [stops, places, city, routeGeometry, isApproximateRoute, currencySymbol]);

    useImperativeHandle(ref, () => ({
      focusStop: (placeId: string, day: number) => {
        const js = `window.focusStop && window.focusStop(${JSON.stringify(
          placeId
        )}, ${day}); true;`;
        webViewRef.current?.injectJavaScript(js);
      },
    }));

    // Focus active stop if changed
    useEffect(() => {
      if (activeStopId && stops.length > 0) {
        const found = stops.find((s) => s.placeId === activeStopId);
        if (found) {
          const js = `window.focusStop && window.focusStop(${JSON.stringify(
            found.placeId
          )}, ${found.day}); true;`;
          webViewRef.current?.injectJavaScript(js);
        }
      }
    }, [activeStopId, stops]);

    const handleMessage = (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data) as {
          type?: string;
          placeId?: string;
          day?: number;
        };

        if (data.type === 'MARKER_TAP' && data.placeId && data.day !== undefined) {
          onSelectStop?.(data.placeId, data.day);
        }
      } catch (e) {
        // Ignore unparseable message
      }
    };

    // Web Platform Fallback / iFrame
    if (Platform.OS === 'web') {
      return (
        <View style={[styles.container, { backgroundColor: colors.background }, style]}>
          <iframe
            srcDoc={htmlContent}
            style={{ width: '100%', height: '100%', border: 'none' } as unknown as React.CSSProperties}
            title="Interactive Route Map"
          />
        </View>
      );
    }

    return (
      <View style={[styles.container, { backgroundColor: colors.background }, style]}>
        <WebView
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: htmlContent }}
          onMessage={handleMessage}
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
