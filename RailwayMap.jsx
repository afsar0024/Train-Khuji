import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { STATIONS } from '../data/stations';
import { getExpandedCorridorCodes } from '../utils/trainTracker';

const TILE_LAYERS = {
  satellite: {
    url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    attribution: '&copy; Google Satellite Hybrid',
  },
  transit: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
};

export default function RailwayMap({
  trainsWithStatus,
  selectedTrainId,
  onSelectTrain,
  lang,
  mapStyle = 'satellite',
  appearance = 'dark',
  showRailTracks = true,
  followMode = false,
  mapCommand = null,
}) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const railLayerRef = useRef(null);

  const layersRef = useRef({
    stations: null,
    routes: null,
    trains: null,
  });

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = L.map(mapRef.current, {
      center: [23.85, 90.35],
      zoom: 7,
      minZoom: 6,
      maxZoom: 19,
      zoomControl: false,
    });

    const initialCfg = TILE_LAYERS[mapStyle] || TILE_LAYERS.satellite;
    tileLayerRef.current = L.tileLayer(initialCfg.url, {
      attribution: initialCfg.attribution,
      maxZoom: 19,
    }).addTo(map);

    railLayerRef.current = L.tileLayer('https://{s}.tiles.openrailwaymap.org/standard/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenRailwayMap',
      maxZoom: 19,
      opacity: 0.85,
    });
    if (showRailTracks) {
      railLayerRef.current.addTo(map);
    }

    layersRef.current.routes = L.layerGroup().addTo(map);
    layersRef.current.stations = L.layerGroup().addTo(map);
    layersRef.current.trains = L.layerGroup().addTo(map);

    Object.values(STATIONS).forEach((st) => {
      const isMajor = ['DA', 'CG', 'SY', 'RJ', 'KHL', 'CXB', 'RP', 'PNC'].includes(st.code);
      const marker = L.circleMarker([st.lat, st.lng], {
        radius: isMajor ? 5 : 3,
        fillColor: st.zone === 'East' ? '#10b981' : st.zone === 'West' ? '#38bdf8' : '#f59e0b',
        color: '#ffffff',
        weight: 1.5,
        opacity: 1,
        fillOpacity: 0.95,
      });
      marker.bindTooltip(
        `<div style="font-family: Inter, sans-serif; font-size: 12px;">
          <strong>${lang === 'bn' ? st.nameBn : st.name}</strong> (${st.code})<br/>
          <span style="color:#94a3b8">${st.zone} Zone • ${st.division}</span>
        </div>`,
        { direction: 'top', offset: [0, -4] }
      );
      marker.addTo(layersRef.current.stations);
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Switch Transit vs Satellite
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_LAYERS[mapStyle] || TILE_LAYERS.satellite;
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
    }).addTo(map);
    if (railLayerRef.current && showRailTracks) {
      railLayerRef.current.bringToFront();
    }
  }, [mapStyle]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !railLayerRef.current) return;
    if (showRailTracks) {
      if (!map.hasLayer(railLayerRef.current)) railLayerRef.current.addTo(map);
      railLayerRef.current.bringToFront();
    } else {
      if (map.hasLayer(railLayerRef.current)) map.removeLayer(railLayerRef.current);
    }
  }, [showRailTracks]);

  // Handle zoom / center / reset commands from the right-side RailRadar dock
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapCommand) return;
    if (mapCommand.type === 'ZOOM_IN') map.zoomIn();
    else if (mapCommand.type === 'ZOOM_OUT') map.zoomOut();
    else if (mapCommand.type === 'CENTER_BD') map.setView([23.85, 90.35], 7, { animate: true });
    else if (mapCommand.type === 'FOCUS_TRAIN' && mapCommand.lat && mapCommand.lng) {
      map.setView([mapCommand.lat, mapCommand.lng], 12, { animate: true });
    }
  }, [mapCommand]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const { routes, trains } = layersRef.current;
    routes.clearLayers();
    trains.clearLayers();

    const selected = trainsWithStatus.find((t) => t.id === selectedTrainId);
    if (selected) {
      const stopCodes = getExpandedCorridorCodes(selected);
      const coords = stopCodes
        .map((code) => STATIONS[code])
        .filter(Boolean)
        .map((st) => [st.lat, st.lng]);

      if (coords.length > 1) {
        L.polyline(coords, {
          color: '#0f172a',
          weight: 7,
          opacity: 0.75,
        }).addTo(routes);
        L.polyline(coords, {
          color: '#22c55e',
          weight: 3.5,
          opacity: 0.95,
          dashArray: '10, 6',
        }).addTo(routes);
      }
    }

    trainsWithStatus.forEach((train) => {
      const { live } = train;
      const isSelected = train.id === selectedTrainId;
      const isRunning = live.status === 'RUNNING';
      const isHalted = live.status === 'AT_STATION';

      const color = isRunning
        ? '#10b981'
        : isHalted
        ? '#f59e0b'
        : live.status === 'OFF_DAY'
        ? '#ef4444'
        : '#64748b';

      const angle = live.bearingDeg ?? 0;
      const isBlueLivery =
        train.type === 'International' ||
        train.rakeType?.toLowerCase().includes('korean') ||
        train.rakeType?.toLowerCase().includes('hyundai');
      const bodyFill = isBlueLivery ? '#1d4ed8' : '#046a38';
      const noseFill = '#dc2626';

      const iconHtml = `
        <div class="real-train-pin ${isSelected ? 'selected' : ''} ${isRunning ? 'running' : ''}" style="--pin-color: ${color}">
          <div class="train-svg-rotator" style="transform: rotate(${angle}deg);">
            ${isRunning ? '<div class="headlight-cone"></div>' : ''}
            <svg width="20" height="36" viewBox="0 0 24 44" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="5" y="26" width="14" height="16" rx="2.5" fill="${bodyFill}" stroke="#e2e8f0" stroke-width="1.2"/>
              <rect x="7" y="28" width="10" height="12" rx="1" fill="#94a3b8" fill-opacity="0.35"/>
              <rect x="9" y="23" width="6" height="4" fill="#0f172a"/>
              <path d="M5 10C5 5.5 7.5 2 12 2C16.5 2 19 5.5 19 10V23C19 23.8 18.3 24.5 17.5 24.5H6.5C5.7 24.5 5 23.8 5 23V10Z" fill="${bodyFill}" stroke="#ffffff" stroke-width="1.3"/>
              <path d="M5.3 9.5C5.6 5.5 8 2.3 12 2.3C16 2.3 18.4 5.5 18.7 9.5H5.3Z" fill="${noseFill}"/>
              <rect x="7.2" y="6.5" width="9.6" height="3.2" rx="1" fill="#38bdf8"/>
              <circle cx="12" cy="15.5" r="2.8" fill="#cbd5e1" fill-opacity="0.7"/>
              <circle cx="12" cy="3.5" r="1.4" fill="#fef08a"/>
            </svg>
          </div>
          ${
            isSelected
              ? `<div class="real-train-label" style="border-color: ${color}">
                  <span class="rtl-dot" style="background: ${color}"></span>
                  <span>${train.number} • ${lang === 'bn' ? train.nameBn : train.name}</span>
                </div>`
              : `<div class="real-train-label mini" style="border-color: ${color}">
                  <span>${train.number}</span>
                </div>`
          }
        </div>
      `;

      const icon = L.divIcon({
        className: 'custom-train-div-icon',
        html: iconHtml,
        iconSize: [46, 46],
        iconAnchor: [23, 23],
      });

      const marker = L.marker([live.lat, live.lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : isRunning ? 500 : 100,
      });

      marker.bindTooltip(
        `<div style="font-family: Inter, sans-serif; font-size: 12px; min-width: 170px;">
          <div style="font-weight:700; color:#10b981">${train.number} • ${lang === 'bn' ? train.nameBn : train.name}</div>
          <div style="margin-top:2px;">${lang === 'bn' ? live.statusLabelBn : live.statusLabel}</div>
          ${live.crossingPoint ? `<div style="color:#cbd5e1; margin-top:2px;">📍 ${lang === 'bn' ? live.crossingPoint.nameBn : live.crossingPoint.name}</div>` : ''}
          ${live.speedKmh > 0 ? `<div style="color:#38bdf8; margin-top:2px;">⚡ ~${live.speedKmh} km/h • ${live.progressPct}%</div>` : ''}
        </div>`,
        { direction: 'top', offset: [0, -10] }
      );

      marker.on('click', () => {
        onSelectTrain(train);
      });

      marker.addTo(trains);
    });
  }, [trainsWithStatus, selectedTrainId, lang, onSelectTrain]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedTrainId) return;
    const selected = trainsWithStatus.find((t) => t.id === selectedTrainId);
    if (selected?.live) {
      if (followMode) {
        map.setView([selected.live.lat, selected.live.lng], 12, { animate: true });
      } else {
        map.panTo([selected.live.lat, selected.live.lng], { animate: true, duration: 0.6 });
      }
    }
  }, [selectedTrainId, followMode]);

  const isDarkTransit = mapStyle === 'transit' && appearance !== 'light';

  return (
    <div className={`map-wrapper ${isDarkTransit ? 'dark-tiles' : 'sat-tiles'}`}>
      <div ref={mapRef} className="leaflet-map-container" />
    </div>
  );
}
