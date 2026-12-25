import React, { useEffect, useMemo, useState } from 'react';
import {
  Train,
  Box,
  Search,
  Clock,
  Globe,
  RefreshCw,
  Navigation,
  Layers,
  Filter,
  Crosshair,
  ShieldCheck,
  MapPin,
  Plus,
  Minus,
  Compass,
  LocateFixed,
  Sun,
  Moon,
  Monitor,
  X,
  List,
  ArrowLeft,
  Check,
} from 'lucide-react';
import { TRAINS } from './data/trains';
import { STATIONS, STATION_LIST } from './data/stations';
import { getBangladeshTime, getTrainLiveStatus, formatTime12h } from './utils/trainTracker';
import RailwayMap from './components/RailwayMap';
import Train3DView from './components/Train3DView';
import TrainDetailModal from './components/TrainDetailModal';

function calcKmDistance(lat1, lng1, lat2, lng2) {
  const dLat = (lat2 - lat1) * 111;
  const dLng = (lng2 - lng1) * 102;
  return Math.round(Math.sqrt(dLat * dLat + dLng * dLng) * 10) / 10;
}

export default function App() {
  const [lang, setLang] = useState('bn');
  const [viewMode, setViewMode] = useState('map'); // 'map' | '3d'
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [fromStation, setFromStation] = useState('');
  const [toStation, setToStation] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedTrainId, setSelectedTrainId] = useState(TRAINS[0].id);
  const [modalTrain, setModalTrain] = useState(null);

  // RailRadar Map Controls
  const [mapStyle, setMapStyle] = useState('satellite'); // 'satellite' | 'transit'
  const [appearance, setAppearance] = useState('auto'); // 'light' | 'dark' | 'auto'
  const [showRailTracks, setShowRailTracks] = useState(true);
  const [followMode, setFollowMode] = useState(false);
  const [activePopover, setActivePopover] = useState(null); // 'layers' | 'legend' | null
  const [mapCommand, setMapCommand] = useState(null);

  // Ephemeral session-only GPS state (never stored in localStorage or disk)
  const [showGpsPrompt, setShowGpsPrompt] = useState(true);
  const [userGps, setUserGps] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [gpsToast, setGpsToast] = useState('');

  // Live BST clock + optional simulated time
  const [bstInfo, setBstInfo] = useState(() => getBangladeshTime());
  const [simMinutes, setSimMinutes] = useState(null);
  const [liveReports, setLiveReports] = useState({});

  useEffect(() => {
    const timer = setInterval(() => {
      setBstInfo(getBangladeshTime());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let es;
    fetch('/api/live')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.reports) setLiveReports(data.reports);
      })
      .catch(() => {});

    try {
      es = new EventSource('/api/stream');
      es.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.reports) setLiveReports(msg.reports);
        } catch {
          // ignore
        }
      };
    } catch {
      // ignore
    }
    return () => {
      if (es) es.close();
    };
  }, []);

  const resolvedAppearance = useMemo(() => {
    if (appearance !== 'auto') return appearance;
    const h = bstInfo.date.getHours();
    return h >= 6 && h < 18 ? 'light' : 'dark';
  }, [appearance, bstInfo]);

  const submitLiveReport = async (trainId, payload) => {
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trainId, ...payload }),
      });
      if (res.ok) {
        const data = await res.json();
        setLiveReports((prev) => ({ ...prev, [trainId]: data.report }));
      }
    } catch {
      setLiveReports((prev) => ({
        ...prev,
        [trainId]: { trainId, ...payload, updatedAt: Date.now() },
      }));
    }
  };

  const clearLiveReport = async (trainId) => {
    try {
      await fetch(`/api/report/${encodeURIComponent(trainId)}`, { method: 'DELETE' });
    } catch {
      // ignore
    }
    setLiveReports((prev) => {
      const copy = { ...prev };
      delete copy[trainId];
      return copy;
    });
  };

  const handleEnableSessionGps = () => {
    if (!navigator.geolocation) {
      setGpsError(lang === 'bn' ? 'আপনার ব্রাউজারে GPS সাপোর্ট নেই।' : 'Geolocation is not supported in this browser.');
      return;
    }
    setGpsLoading(true);
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserGps({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setGpsLoading(false);
        setShowGpsPrompt(false);
      },
      () => {
        setGpsLoading(false);
        setGpsError(
          lang === 'bn'
            ? 'GPS অনুমতি পাওয়া যায়নি। ব্রাউজার থেকে লোকেশন Allow করুন।'
            : 'Location permission denied. Please allow location access.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleShareMyGps = (train) => {
    if (!navigator.geolocation) return;
    setGpsToast(lang === 'bn' ? 'GPS লোকেশন আপডেট হচ্ছে...' : 'Updating live GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        submitLiveReport(train.id, {
          lat: Number(latitude.toFixed(5)),
          lng: Number(longitude.toFixed(5)),
          delayMinutes: liveReports[train.id]?.delayMinutes || 0,
          source: 'LIVE_GPS',
          note: 'Passenger Live GPS',
        });
        setGpsToast(
          lang === 'bn'
            ? `লাইভ GPS শেয়ার হয়েছে (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`
            : `Live GPS shared (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`
        );
        setTimeout(() => setGpsToast(''), 4000);
      },
      () => {
        setGpsToast(lang === 'bn' ? 'GPS অনুমতি পাওয়া যায়নি' : 'GPS permission denied');
        setTimeout(() => setGpsToast(''), 4000);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const trainsWithStatus = useMemo(() => {
    return TRAINS.map((train) => ({
      ...train,
      live: getTrainLiveStatus(train, bstInfo, simMinutes, liveReports[train.id] || null),
    }));
  }, [bstInfo, simMinutes, liveReports]);

  const filteredTrains = useMemo(() => {
    return trainsWithStatus.filter((t) => {
      if (statusFilter === 'RUNNING' && t.live.status !== 'RUNNING' && t.live.status !== 'AT_STATION') {
        return false;
      }
      if (statusFilter === 'NON_STOP' && t.type !== 'Non-Stop Intercity') return false;
      if (statusFilter === 'INTL' && t.type !== 'International') return false;

      if (fromStation && toStation) {
        const idxFrom = t.stops.findIndex((s) => s.stationCode === fromStation);
        const idxTo = t.stops.findIndex((s) => s.stationCode === toStation);
        if (idxFrom === -1 || idxTo === -1 || idxFrom >= idxTo) return false;
      } else if (fromStation) {
        if (!t.stops.some((s) => s.stationCode === fromStation)) return false;
      } else if (toStation) {
        if (!t.stops.some((s) => s.stationCode === toStation)) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = t.name.toLowerCase().includes(q) || t.nameBn.includes(q);
        const matchNum = t.number.includes(q);
        const matchStop = t.stops.some((s) => {
          const st = STATIONS[s.stationCode];
          return st && (st.name.toLowerCase().includes(q) || st.nameBn.includes(q));
        });
        if (!matchName && !matchNum && !matchStop) return false;
      }
      return true;
    });
  }, [trainsWithStatus, statusFilter, fromStation, toStation, searchQuery]);

  const selectedTrain = useMemo(
    () => trainsWithStatus.find((t) => t.id === selectedTrainId) || filteredTrains[0] || trainsWithStatus[0],
    [trainsWithStatus, selectedTrainId, filteredTrains]
  );

  const stats = useMemo(() => {
    const running = trainsWithStatus.filter((t) => t.live.status === 'RUNNING').length;
    const halted = trainsWithStatus.filter((t) => t.live.status === 'AT_STATION').length;
    const offDay = trainsWithStatus.filter((t) => t.live.status === 'OFF_DAY').length;
    return { total: trainsWithStatus.length, running, halted, offDay };
  }, [trainsWithStatus]);

  const displaySimTime = () => {
    if (simMinutes === null) return bstInfo.formatted12h;
    const h = Math.floor(simMinutes / 60);
    const m = Math.floor(simMinutes % 60);
    return formatTime12h(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  };

  return (
    <div className={`radar-shell ${resolvedAppearance === 'light' ? 'theme-light' : 'theme-dark'}`}>
      {/* Full-Screen Map or 3D Earth View */}
      {viewMode === '3d' ? (
        <main className="fullscreen-3d">
          <div className="top-3d-bar">
            <button className="pill-back-btn" onClick={() => setViewMode('map')}>
              <ArrowLeft size={15} />
              <span>{lang === 'bn' ? 'ম্যাপে ফিরুন' : 'Back to Map'}</span>
            </button>
            <div className="train-selector-strip">
              {filteredTrains.slice(0, 20).map((t) => (
                <button
                  key={t.id}
                  className={`mini-train-chip ${selectedTrain?.id === t.id ? 'active' : ''}`}
                  onClick={() => setSelectedTrainId(t.id)}
                >
                  <span className="chip-num">{t.number}</span>
                  <span>{lang === 'bn' ? t.nameBn : t.name}</span>
                </button>
              ))}
            </div>
          </div>
          <Train3DView train={selectedTrain} lang={lang} />
        </main>
      ) : (
        <main className="fullscreen-map-stage">
          <RailwayMap
            trainsWithStatus={filteredTrains}
            selectedTrainId={selectedTrain?.id}
            onSelectTrain={(t) => setSelectedTrainId(t.id)}
            lang={lang}
            mapStyle={mapStyle}
            appearance={resolvedAppearance}
            showRailTracks={showRailTracks}
            followMode={followMode}
            mapCommand={mapCommand}
          />

          {/* Floating Top-Center RailRadar Search Pill */}
          <div className="radar-top-center">
            <div className="radar-search-pill">
              <button
                className="radar-brand-btn"
                onClick={() => setListOpen((v) => !v)}
                title={lang === 'bn' ? 'সব ট্রেনের তালিকা' : 'All Trains List'}
              >
                <span className="radar-logo-orb">
                  <Train size={15} />
                </span>
                <span className="radar-brand-text">Train Khuji</span>
              </button>

              <div className="radar-divider" />

              <input
                type="text"
                className="radar-search-input"
                placeholder={
                  lang === 'bn'
                    ? 'ট্রেন, নম্বর বা স্টেশন খুঁজুন...'
                    : 'Search train, station, or route...'
                }
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
              />

              {searchQuery && (
                <button
                  className="radar-clear-btn"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}

              <button
                className="radar-icon-btn"
                onClick={() => setSearchOpen((s) => !s)}
                aria-label="Search"
              >
                <Search size={16} />
              </button>

              <button
                className="radar-lang-chip"
                onClick={() => setLang((l) => (l === 'bn' ? 'en' : 'bn'))}
              >
                <Globe size={13} />
                <span>{lang === 'bn' ? 'EN' : 'বাংলা'}</span>
              </button>
            </div>

            {/* Session GPS Privacy Chip right below search pill when active */}
            {userGps && selectedTrain && (
              <div className="radar-gps-chip">
                <ShieldCheck size={13} className="text-emerald" />
                <span>
                  {lang === 'bn'
                    ? `GPS চালু (সংরক্ষিত নয়) • #${selectedTrain.number} আপনার থেকে ~${calcKmDistance(
                        userGps.lat,
                        userGps.lng,
                        selectedTrain.live.lat,
                        selectedTrain.live.lng
                      )} কিমি দূরে`
                    : `GPS Live (Not Stored) • #${selectedTrain.number} is ~${calcKmDistance(
                        userGps.lat,
                        userGps.lng,
                        selectedTrain.live.lat,
                        selectedTrain.live.lng
                      )} km away`}
                </span>
                <button onClick={() => setUserGps(null)} title="Turn off GPS">
                  <X size={12} />
                </button>
              </div>
            )}

            {/* Floating Search Results Dropdown */}
            {searchOpen && (
              <div className="radar-search-dropdown">
                <div className="rsd-filters">
                  {[
                    { id: 'ALL', label: lang === 'bn' ? `সব (${stats.total})` : `All (${stats.total})` },
                    { id: 'RUNNING', label: lang === 'bn' ? `চলমান (${stats.running})` : `Running (${stats.running})` },
                    { id: 'NON_STOP', label: lang === 'bn' ? 'নন-স্টপ' : 'Non-Stop' },
                    { id: 'INTL', label: lang === 'bn' ? 'আন্তর্জাতিক' : 'Intl' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      className={`chip ${statusFilter === c.id ? 'active' : ''}`}
                      onClick={() => setStatusFilter(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                  <button className="rsd-close" onClick={() => setSearchOpen(false)}>
                    <X size={14} />
                  </button>
                </div>

                <div className="rsd-route-row">
                  <select value={fromStation} onChange={(e) => setFromStation(e.target.value)}>
                    <option value="">{lang === 'bn' ? 'যাত্রা শুরু (সব)' : 'From: All'}</option>
                    {STATION_LIST.map((st) => (
                      <option key={st.code} value={st.code}>
                        {lang === 'bn' ? st.nameBn : st.name} ({st.code})
                      </option>
                    ))}
                  </select>
                  <select value={toStation} onChange={(e) => setToStation(e.target.value)}>
                    <option value="">{lang === 'bn' ? 'গন্তব্য (সব)' : 'To: All'}</option>
                    {STATION_LIST.map((st) => (
                      <option key={st.code} value={st.code}>
                        {lang === 'bn' ? st.nameBn : st.name} ({st.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rsd-list">
                  {filteredTrains.slice(0, 12).map((t) => (
                    <div
                      key={t.id}
                      className={`rsd-item ${selectedTrain?.id === t.id ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedTrainId(t.id);
                        setSearchOpen(false);
                        setMapCommand({ type: 'FOCUS_TRAIN', lat: t.live.lat, lng: t.live.lng, ts: Date.now() });
                      }}
                    >
                      <span className="rsd-num">{t.number}</span>
                      <div className="rsd-info">
                        <strong>{lang === 'bn' ? t.nameBn : t.name}</strong>
                        <span>
                          {lang === 'bn' ? t.live.statusLabelBn : t.live.statusLabel}
                        </span>
                      </div>
                      <span className={`status-pill ${t.live.status.toLowerCase()}`}>
                        {t.live.speedKmh > 0 ? `${t.live.speedKmh} km/h` : t.live.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Floating Left All-Trains Drawer (toggled via Train Khuji logo or List button) */}
          {listOpen && (
            <aside className="radar-left-drawer">
              <div className="rld-head">
                <div>
                  <strong>{lang === 'bn' ? 'সকল ট্রেন' : 'All BD Trains'} ({filteredTrains.length})</strong>
                  <span className="rld-clock">{displaySimTime()} BST</span>
                </div>
                <button className="btn-close" onClick={() => setListOpen(false)}>
                  <X size={16} />
                </button>
              </div>
              <div className="rld-body">
                {filteredTrains.map((train) => {
                  const origin = STATIONS[train.stops[0].stationCode];
                  const dest = STATIONS[train.stops[train.stops.length - 1].stationCode];
                  return (
                    <div
                      key={train.id}
                      className={`rld-card ${selectedTrain?.id === train.id ? 'selected' : ''}`}
                      onClick={() => {
                        setSelectedTrainId(train.id);
                        setMapCommand({ type: 'FOCUS_TRAIN', lat: train.live.lat, lng: train.live.lng, ts: Date.now() });
                      }}
                    >
                      <div className="rld-card-top">
                        <span className="train-num-badge">{train.number}</span>
                        <div className="rld-name">{lang === 'bn' ? train.nameBn : train.name}</div>
                        <span className={`status-pill ${train.live.status.toLowerCase()}`}>
                          {train.live.speedKmh > 0 ? `${train.live.speedKmh} km/h` : `${train.live.progressPct}%`}
                        </span>
                      </div>
                      <div className="rld-route">
                        {lang === 'bn' ? origin?.nameBn : origin?.name} → {lang === 'bn' ? dest?.nameBn : dest?.name}
                      </div>
                      <div className="rld-loc">
                        📍 {lang === 'bn' ? train.live.currentLocationTextBn : train.live.currentLocationText}
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>
          )}

          {/* Floating Right-Side Vertical Control Dock (RailRadar Style) */}
          <div className="radar-right-dock">
            <div className="dock-group">
              <button
                className={`dock-btn ${activePopover === 'layers' ? 'active' : ''}`}
                onClick={() => setActivePopover((p) => (p === 'layers' ? null : 'layers'))}
              >
                <Layers size={18} />
                <span>{lang === 'bn' ? 'লেয়ার' : 'Layers'}</span>
              </button>
              <button
                className={`dock-btn ${activePopover === 'legend' ? 'active' : ''}`}
                onClick={() => setActivePopover((p) => (p === 'legend' ? null : 'legend'))}
              >
                <Filter size={18} />
                <span>{lang === 'bn' ? 'তথ্য' : 'Legend'}</span>
              </button>
              <button className="dock-btn" onClick={() => setViewMode('3d')}>
                <Box size={18} />
                <span>3D</span>
              </button>
              <button
                className={`dock-btn ${followMode ? 'active' : ''}`}
                onClick={() => {
                  setFollowMode((f) => !f);
                  if (selectedTrain?.live) {
                    setMapCommand({
                      type: 'FOCUS_TRAIN',
                      lat: selectedTrain.live.lat,
                      lng: selectedTrain.live.lng,
                      ts: Date.now(),
                    });
                  }
                }}
              >
                <Crosshair size={18} />
                <span>{lang === 'bn' ? 'ফোকাস' : 'Focus'}</span>
              </button>
            </div>

            <div className="dock-group compact">
              <button
                className={`dock-icon-btn ${userGps ? 'active' : ''}`}
                onClick={() => (userGps ? setUserGps(null) : setShowGpsPrompt(true))}
                title={lang === 'bn' ? 'আমার GPS' : 'My GPS'}
              >
                <Navigation size={17} />
              </button>
              <button
                className="dock-icon-btn"
                onClick={() => setMapCommand({ type: 'CENTER_BD', ts: Date.now() })}
                title={lang === 'bn' ? 'বাংলাদেশ ভিউ' : 'Center Bangladesh'}
              >
                <Compass size={17} />
              </button>
              <button
                className="dock-icon-btn"
                onClick={() => setSimMinutes(null)}
                title={lang === 'bn' ? 'লাইভ সময়' : 'Live Time'}
              >
                <RefreshCw size={17} />
              </button>
              <button
                className="dock-icon-btn"
                onClick={() =>
                  selectedTrain?.live &&
                  setMapCommand({
                    type: 'FOCUS_TRAIN',
                    lat: selectedTrain.live.lat,
                    lng: selectedTrain.live.lng,
                    ts: Date.now(),
                  })
                }
                title={lang === 'bn' ? 'ট্রেনে যান' : 'Locate Train'}
              >
                <LocateFixed size={17} />
              </button>
              <button
                className="dock-icon-btn"
                onClick={() => setMapCommand({ type: 'ZOOM_IN', ts: Date.now() })}
                title="Zoom In"
              >
                <Plus size={17} />
              </button>
              <button
                className="dock-icon-btn"
                onClick={() => setMapCommand({ type: 'ZOOM_OUT', ts: Date.now() })}
                title="Zoom Out"
              >
                <Minus size={17} />
              </button>
            </div>
          </div>

          {/* RailRadar Layers & Appearance Popover (Screenshot 2 Style) */}
          {activePopover === 'layers' && (
            <div className="radar-popover layers-popover">
              <div className="layer-cards-grid">
                <button
                  className={`layer-card ${mapStyle === 'transit' ? 'selected' : ''}`}
                  onClick={() => setMapStyle('transit')}
                >
                  <div className="layer-thumb transit-thumb">
                    {mapStyle === 'transit' && (
                      <span className="layer-check">
                        <Check size={12} />
                      </span>
                    )}
                  </div>
                  <span>{lang === 'bn' ? 'ট্রানজিট' : 'Transit'}</span>
                </button>

                <button
                  className={`layer-card ${mapStyle === 'satellite' ? 'selected' : ''}`}
                  onClick={() => setMapStyle('satellite')}
                >
                  <div className="layer-thumb sat-thumb">
                    {mapStyle === 'satellite' && (
                      <span className="layer-check">
                        <Check size={12} />
                      </span>
                    )}
                  </div>
                  <span>{lang === 'bn' ? 'স‍্যাটেলাইট' : 'Satellite'}</span>
                </button>
              </div>

              <div className="pop-divider" />
              <div className="pop-section-label">APPEARANCE</div>
              <div className="appearance-segmented">
                <button
                  className={appearance === 'light' ? 'active' : ''}
                  onClick={() => setAppearance('light')}
                >
                  <Sun size={13} />
                  <span>Light</span>
                </button>
                <button
                  className={appearance === 'dark' ? 'active' : ''}
                  onClick={() => setAppearance('dark')}
                >
                  <Moon size={13} />
                  <span>Dark</span>
                </button>
                <button
                  className={appearance === 'auto' ? 'active' : ''}
                  onClick={() => setAppearance('auto')}
                >
                  <Monitor size={13} />
                  <span>Auto</span>
                </button>
              </div>

              <label className="rail-line-toggle">
                <input
                  type="checkbox"
                  checked={showRailTracks}
                  onChange={(e) => setShowRailTracks(e.target.checked)}
                />
                <span>{lang === 'bn' ? 'OpenRailwayMap রেল লাইন দেখান' : 'Show Real Rail Line Overlay'}</span>
              </label>
            </div>
          )}

          {/* Legend & Time Simulator Popover */}
          {activePopover === 'legend' && (
            <div className="radar-popover legend-popover">
              <div className="pop-section-label">{lang === 'bn' ? 'লাইভ স্ট্যাটাস' : 'LIVE STATUS'}</div>
              <div className="legend-rows">
                <span><i className="dot running" /> {lang === 'bn' ? 'চলমান' : 'Running'} ({stats.running})</span>
                <span><i className="dot halted" /> {lang === 'bn' ? 'স্টেশনে' : 'At Station'} ({stats.halted})</span>
                <span><i className="dot scheduled" /> {lang === 'bn' ? 'নির্ধারিত' : 'Scheduled'}</span>
                <span><i className="dot offday" /> {lang === 'bn' ? 'সাপ্তাহিক বন্ধ' : 'Off-Day'} ({stats.offDay})</span>
              </div>
              <div className="pop-divider" />
              <div className="pop-section-label">
                <Clock size={12} /> BST: {displaySimTime()} {simMinutes !== null ? '(SIM)' : ''}
              </div>
              <input
                type="range"
                min="0"
                max="1439"
                className="legend-slider"
                value={simMinutes !== null ? simMinutes : Math.floor(bstInfo.minutes)}
                onChange={(e) => setSimMinutes(Number(e.target.value))}
              />
              {simMinutes !== null && (
                <button className="reset-time-btn" onClick={() => setSimMinutes(null)}>
                  <RefreshCw size={12} />
                  <span>{lang === 'bn' ? 'লাইভ সময়ে ফিরুন' : 'Reset to Live'}</span>
                </button>
              )}
            </div>
          )}

          {/* Floating Bottom-Left Selected Train Summary Card */}
          {selectedTrain && (
            <div className="radar-bottom-card">
              <div className="rbc-top">
                <div className="rbc-title">
                  <span className="train-num-badge">{selectedTrain.number}</span>
                  <div>
                    <h3>{lang === 'bn' ? selectedTrain.nameBn : selectedTrain.name}</h3>
                    <span className="rbc-sub">
                      {lang === 'bn'
                        ? STATIONS[selectedTrain.stops[0].stationCode]?.nameBn
                        : STATIONS[selectedTrain.stops[0].stationCode]?.name}{' '}
                      →{' '}
                      {lang === 'bn'
                        ? STATIONS[selectedTrain.stops[selectedTrain.stops.length - 1].stationCode]?.nameBn
                        : STATIONS[selectedTrain.stops[selectedTrain.stops.length - 1].stationCode]?.name}
                    </span>
                  </div>
                </div>
                <span className={`status-pill ${selectedTrain.live.status.toLowerCase()}`}>
                  {lang === 'bn' ? selectedTrain.live.statusLabelBn : selectedTrain.live.statusLabel}
                </span>
              </div>

              <div className="rbc-meta">
                <span>
                  📍{' '}
                  {selectedTrain.live.crossingPoint
                    ? `${lang === 'bn' ? 'অতিক্রম:' : 'Crossing:'} ${
                        lang === 'bn'
                          ? selectedTrain.live.crossingPoint.nameBn
                          : selectedTrain.live.crossingPoint.name
                      }`
                    : lang === 'bn'
                    ? selectedTrain.live.currentLocationTextBn
                    : selectedTrain.live.currentLocationText}
                </span>
                {selectedTrain.live.speedKmh > 0 && <span>⚡ ~{selectedTrain.live.speedKmh} km/h</span>}
                <span>{selectedTrain.live.progressPct}%</span>
              </div>

              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${selectedTrain.live.progressPct}%` }} />
              </div>

              <div className="rbc-actions">
                <button className="btn-3d" onClick={() => setViewMode('3d')}>
                  <Box size={14} />
                  <span>{lang === 'bn' ? 'Google Earth 3D' : '3D Earth View'}</span>
                </button>
                <button className="btn-sm btn-details" onClick={() => setModalTrain(selectedTrain)}>
                  <List size={14} />
                  <span>{lang === 'bn' ? 'সময়সূচী ও ভাড়া' : 'All Details'}</span>
                </button>
                <button className="btn-sm btn-gps-sm" onClick={() => handleShareMyGps(selectedTrain)}>
                  <Crosshair size={13} />
                  <span>{lang === 'bn' ? 'GPS শেয়ার' : 'Share GPS'}</span>
                </button>
                {[0, 15].map((d) => (
                  <button
                    key={d}
                    className={`hud-btn ${selectedTrain.live.delayMinutes === d ? 'active' : ''}`}
                    onClick={() =>
                      d === 0
                        ? clearLiveReport(selectedTrain.id)
                        : submitLiveReport(selectedTrain.id, { delayMinutes: d, source: 'DELAY_REPORT' })
                    }
                  >
                    {d === 0 ? (lang === 'bn' ? 'সময়মতো' : 'On Time') : `+${d}m`}
                  </button>
                ))}
              </div>
              {gpsToast && <div className="gps-toast">{gpsToast}</div>}
            </div>
          )}
        </main>
      )}

      {/* Detailed Modal */}
      <TrainDetailModal
        train={modalTrain}
        onClose={() => setModalTrain(null)}
        onOpen3D={(t) => {
          setModalTrain(null);
          setSelectedTrainId(t.id);
          setViewMode('3d');
        }}
        lang={lang}
      />

      {/* Initial GPS Permission & Privacy Modal */}
      {showGpsPrompt && (
        <div className="modal-backdrop">
          <div className="gps-welcome-card">
            <div className="gwc-icon">
              <MapPin size={26} />
            </div>
            <h2>
              {lang === 'bn'
                ? 'লাইভ রেল লোকেশন দেখতে GPS অন করুন'
                : 'Enable GPS for Live Rail Location'}
            </h2>
            <p className="gwc-desc">
              {lang === 'bn'
                ? 'আপনার GPS অন করলে আপনি লাইভে রেলের লোকেশন, কাছাকাছি স্টেশন এবং ট্রেন আপনার থেকে কত দূরে আছে তা দেখতে পাবেন।'
                : 'Turn on your GPS to see live railway locations, nearby stations, and how far each train is from you.'}
            </p>
            <div className="gwc-privacy-box">
              <ShieldCheck size={18} className="text-emerald" />
              <span>
                {lang === 'bn'
                  ? 'গোপনীয়তা নিশ্চয়তা: আপনার লোকেশন তথ্য কোনো ডাটাবেস বা সার্ভারে স্থায়ীভাবে সংরক্ষণ (store) করা হয় না — শুধুমাত্র এই মুহূর্তে লাইভ দেখানোর জন্যই ব্যবহৃত হয়।'
                  : 'Privacy Guarantee: Your location is never stored permanently anywhere — it is used only during your current session to show live distance and rail updates.'}
              </span>
            </div>
            {gpsError && <div className="gwc-error">{gpsError}</div>}
            <div className="gwc-actions">
              <button
                className="btn-gps-primary"
                onClick={handleEnableSessionGps}
                disabled={gpsLoading}
              >
                <Crosshair size={16} />
                <span>
                  {gpsLoading
                    ? lang === 'bn' ? 'লোকেশন নেওয়া হচ্ছে...' : 'Getting location...'
                    : lang === 'bn' ? 'GPS অন করুন ও লাইভ দেখুন' : 'Enable GPS & View Live'}
                </span>
              </button>
              <button
                className="btn-gps-skip"
                onClick={() => setShowGpsPrompt(false)}
              >
                {lang === 'bn' ? 'এখন নয়, শুধু সময়সূচী দেখুন' : 'Not now, view schedule only'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
