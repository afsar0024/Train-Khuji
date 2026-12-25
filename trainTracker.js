import { STATIONS } from '../data/stations';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Key intermediate towns & railway crossing points across Bangladesh
const CROSSING_POINTS = [
  { name: 'Tongi Junction', nameBn: 'টঙ্গী জংশন', lat: 23.8915, lng: 90.4023 },
  { name: 'Pubail', nameBn: 'পুবাইল', lat: 23.9288, lng: 90.4912 },
  { name: 'Ghorashal Flag', nameBn: 'ঘোড়াশাল ফ্ল্যাগ', lat: 23.9631, lng: 90.6352 },
  { name: 'Methikanda', nameBn: 'মেথীকান্দা', lat: 23.9721, lng: 90.8415 },
  { name: 'Ashuganj', nameBn: 'আশুগঞ্জ', lat: 24.0378, lng: 91.0124 },
  { name: 'Azampur', nameBn: 'আজমপুর', lat: 23.8935, lng: 91.2131 },
  { name: 'Kasba', nameBn: 'কসবা', lat: 23.7364, lng: 91.1631 },
  { name: 'Gunabati', nameBn: 'গুণবতী', lat: 23.1125, lng: 91.2845 },
  { name: 'Chinki Astana', nameBn: 'চিনকি আস্তানা', lat: 22.8452, lng: 91.5231 },
  { name: 'Sitakunda', nameBn: 'সীতাকুণ্ড', lat: 22.6202, lng: 91.6584 },
  { name: 'Bhatiary', nameBn: 'ভাটিয়ারী', lat: 22.4351, lng: 91.7412 },
  { name: 'Dohazari', nameBn: 'দোহাজারী', lat: 22.1645, lng: 92.0694 },
  { name: 'Lohagara', nameBn: 'লোহাগাড়া', lat: 22.0085, lng: 92.1045 },
  { name: 'Dulahazara', nameBn: 'ডুলাহাজারা', lat: 21.6625, lng: 92.0641 },
  { name: 'Ramu', nameBn: 'রামু', lat: 21.4321, lng: 92.1014 },
  { name: 'Harashpur', nameBn: 'হরষপুর', lat: 24.0842, lng: 91.2854 },
  { name: 'Noapara (Sylhet)', nameBn: 'নোয়াপাড়া', lat: 24.1652, lng: 91.3754 },
  { name: 'Satgaon', nameBn: 'সাতগাঁও', lat: 24.3045, lng: 91.6542 },
  { name: 'Bhanugach', nameBn: 'ভানুগাছ', lat: 24.3512, lng: 91.8542 },
  { name: 'Shamshernagar', nameBn: 'শমশেরনগর', lat: 24.4125, lng: 91.9125 },
  { name: 'Maijgaon', nameBn: 'মাইজগাঁও', lat: 24.6912, lng: 91.9412 },
  { name: 'Mouchak', nameBn: 'মৌচাক', lat: 24.0512, lng: 90.2954 },
  { name: 'Mirzapur', nameBn: 'মির্জাপুর', lat: 24.1028, lng: 90.0984 },
  { name: 'Jamuna Bridge', nameBn: 'যমুনা সেতু', lat: 24.3995, lng: 89.7785 },
  { name: 'Bhangoora', nameBn: 'ভাঙ্গুড়া', lat: 24.2285, lng: 89.4012 },
  { name: 'Muladuli', nameBn: 'মুলাডুলি', lat: 24.1654, lng: 89.1524 },
  { name: 'Abdulpur', nameBn: 'আব্দুলপুর', lat: 24.2854, lng: 88.9912 },
  { name: 'Akkelpur', nameBn: 'আক্কেলপুর', lat: 24.9765, lng: 89.0215 },
  { name: 'Panchbibi', nameBn: 'পাঁচবিবি', lat: 25.1885, lng: 89.0235 },
  { name: 'Hili', nameBn: 'হিলি', lat: 25.2845, lng: 89.0154 },
  { name: 'Birampur', nameBn: 'বিরামপুর', lat: 25.3881, lng: 88.9885 },
  { name: 'Phulbari', nameBn: 'ফুলবাড়ী', lat: 25.4952, lng: 88.9524 },
  { name: 'Chirirbandar', nameBn: 'চিরিরবন্দর', lat: 25.6451, lng: 88.7812 },
  { name: 'Setabganj', nameBn: 'সেতাবগঞ্জ', lat: 25.8054, lng: 88.5012 },
  { name: 'Pirganj', nameBn: 'পীরগঞ্জ', lat: 25.8542, lng: 88.3612 },
  { name: 'Ruhia', nameBn: 'রুহিয়া', lat: 26.1854, lng: 88.4512 },
  { name: 'Bheramara', nameBn: 'ভেড়ামারা', lat: 24.0221, lng: 88.9912 },
  { name: 'Poradaha', nameBn: 'পোড়াদহ', lat: 23.8612, lng: 89.0112 },
  { name: 'Alamdanga', nameBn: 'আলমডাঙ্গা', lat: 23.7584, lng: 88.9485 },
  { name: 'Darshana', nameBn: 'দর্শনা', lat: 23.5245, lng: 88.8012 },
  { name: 'Kotchandpur', nameBn: 'কোটচাঁদপুর', lat: 23.4085, lng: 89.0085 },
  { name: 'Mubarakganj', nameBn: 'মোবারকগঞ্জ', lat: 23.3485, lng: 89.1385 },
  { name: 'Noapara (Jessore)', nameBn: 'নওয়াপাড়া', lat: 23.0285, lng: 89.3912 },
  { name: 'Padma Bridge', nameBn: 'পদ্মা সেতু', lat: 23.4552, lng: 90.2645 },
  { name: 'Mawa', nameBn: 'মাওয়া', lat: 23.4754, lng: 90.2785 },
  { name: 'Gafargaon', nameBn: 'গফরগাঁও', lat: 24.4325, lng: 90.5585 },
  { name: 'Bidyaganj', nameBn: 'বিদ্যাগঞ্জ', lat: 24.8354, lng: 90.2451 },
];

export function getExpandedCorridorCodes(train) {
  let stopCodes = train.stops.map((s) => s.stationCode);
  if (stopCodes.includes('DA') && stopCodes.includes('CG') && stopCodes.length <= 4) {
    const isReverse = stopCodes[0] === 'CG' || stopCodes[0] === 'CXB';
    const ctgCorridor = ['DA', 'BMAN', 'NRD', 'BHB', 'BBRIA', 'AK', 'CM', 'LKS', 'FN', 'CG'];
    stopCodes = isReverse ? [...ctgCorridor].reverse() : ctgCorridor;
    if (train.stops.some((s) => s.stationCode === 'CXB')) {
      stopCodes = isReverse ? ['CXB', 'CHP', ...stopCodes] : [...stopCodes, 'CHP', 'CXB'];
    }
  } else if (stopCodes.includes('DA') && stopCodes.includes('RJ') && stopCodes.length <= 3) {
    const isReverse = stopCodes[0] === 'RJ';
    const rjCorridor = ['DA', 'BMAN', 'JOY', 'TGL', 'BB', 'SRJ', 'ULL', 'CHM', 'ISD', 'RJ'];
    stopCodes = isReverse ? [...rjCorridor].reverse() : rjCorridor;
  } else if (train.id === 'maitree-3107') {
    stopCodes = ['DA', 'BMAN', 'JOY', 'TGL', 'BB', 'ULL', 'ISD', 'KST', 'CDG', 'KOL'];
  }
  return stopCodes;
}

function interpolateAlongCorridor(train, fromCode, toCode, t) {
  const codes = getExpandedCorridorCodes(train);
  const startIdx = codes.indexOf(fromCode);
  const endIdx = codes.indexOf(toCode);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx + 1) {
    const a = STATIONS[fromCode];
    const b = STATIONS[toCode];
    const bearingDeg = (Math.atan2(b.lng - a.lng, b.lat - a.lat) * 180) / Math.PI;
    return {
      lat: a.lat + (b.lat - a.lat) * t,
      lng: a.lng + (b.lng - a.lng) * t,
      bearingDeg,
    };
  }

  const subPoints = codes.slice(startIdx, endIdx + 1).map((c) => STATIONS[c]).filter(Boolean);
  const segLens = [];
  let totalLen = 0;
  for (let i = 0; i < subPoints.length - 1; i++) {
    const dLat = subPoints[i + 1].lat - subPoints[i].lat;
    const dLng = subPoints[i + 1].lng - subPoints[i].lng;
    const len = Math.sqrt(dLat * dLat + dLng * dLng);
    segLens.push(len);
    totalLen += len;
  }

  let target = t * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    if (target <= segLens[i] || i === segLens.length - 1) {
      const localT = segLens[i] > 0 ? Math.min(1, Math.max(0, target / segLens[i])) : 0;
      const a = subPoints[i];
      const b = subPoints[i + 1];
      const bearingDeg = (Math.atan2(b.lng - a.lng, b.lat - a.lat) * 180) / Math.PI;
      return {
        lat: a.lat + (b.lat - a.lat) * localT,
        lng: a.lng + (b.lng - a.lng) * localT,
        bearingDeg,
      };
    }
    target -= segLens[i];
  }
  const last = subPoints[subPoints.length - 1];
  return { lat: last.lat, lng: last.lng, bearingDeg: 0 };
}

function findNearestCrossing(lat, lng) {
  let best = null;
  let minKm = Infinity;
  const allPoints = [...Object.values(STATIONS), ...CROSSING_POINTS];
  for (const pt of allPoints) {
    const dLat = (pt.lat - lat) * 111;
    const dLng = (pt.lng - lng) * 102;
    const dist = Math.sqrt(dLat * dLat + dLng * dLng);
    if (dist < minKm) {
      minKm = dist;
      best = pt;
    }
  }
  return best ? { name: best.name, nameBn: best.nameBn, distKm: Math.round(minKm * 10) / 10 } : null;
}

/**
 * Returns current Date shifted to Bangladesh Standard Time (UTC+6)
 * or uses a custom minutes-of-day override if provided.
 */
export function getBangladeshTime(customDate = null) {
  const base = customDate || new Date();
  const utcMs = base.getTime() + base.getTimezoneOffset() * 60000;
  const bstDate = new Date(utcMs + 6 * 3600000);
  return {
    date: bstDate,
    dayName: DAYS[bstDate.getDay()],
    dayShort: DAYS_SHORT[bstDate.getDay()],
    minutes: bstDate.getHours() * 60 + bstDate.getMinutes() + bstDate.getSeconds() / 60,
    formattedTime: bstDate.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }),
    formatted12h: bstDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }),
  };
}

export function parseTimeToMinutes(timeStr) {
  if (!timeStr) return null;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function formatTime12h(timeStr) {
  if (!timeStr) return '—';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatDurationMinutes(mins) {
  const total = Math.max(0, Math.round(mins));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

/**
 * Normalizes a train's stop timeline into monotonically increasing minutes
 * starting from the first departure, supporting overnight runs.
 */
function buildTimeline(stops) {
  const timeline = [];
  let dayOffset = 0;
  let lastMin = -1;

  for (let i = 0; i < stops.length; i++) {
    const s = stops[i];
    let arrMin = parseTimeToMinutes(s.arrival);
    let depMin = parseTimeToMinutes(s.departure);

    if (arrMin !== null) {
      if (lastMin !== -1 && arrMin + dayOffset < lastMin) {
        dayOffset += 1440;
      }
      arrMin += dayOffset;
      lastMin = arrMin;
    }

    if (depMin !== null) {
      if (lastMin !== -1 && depMin + dayOffset < lastMin) {
        dayOffset += 1440;
      }
      depMin += dayOffset;
      lastMin = depMin;
    }

    timeline.push({
      ...s,
      station: STATIONS[s.stationCode],
      arrMin,
      depMin,
    });
  }
  return timeline;
}

function isOffDayToday(offDayStr, dayName, dayShort) {
  if (!offDayStr || offDayStr === 'No Off-day') return false;
  return offDayStr.includes(dayName) || offDayStr.includes(dayShort);
}

/**
 * Computes live estimated position, progress, speed, and next stop for a train,
 * incorporating any real-time GPS or delay report.
 */
export function getTrainLiveStatus(train, bstInfo, customMinutesOverride = null, liveReport = null) {
  const timeline = buildTimeline(train.stops);
  const firstDep = timeline[0].depMin;
  const lastArr = timeline[timeline.length - 1].arrMin;
  const totalDuration = lastArr - firstDep;

  const delayMinutes = liveReport?.delayMinutes || 0;
  const rawNowMin = customMinutesOverride !== null ? customMinutesOverride : bstInfo.minutes;
  const nowMin = rawNowMin - delayMinutes;
  const offToday = isOffDayToday(train.offDay, bstInfo.dayName, bstInfo.dayShort);

  const hasFreshGps =
    liveReport &&
    typeof liveReport.lat === 'number' &&
    typeof liveReport.lng === 'number' &&
    Date.now() - liveReport.updatedAt < 3 * 3600 * 1000;

  const attachLiveMeta = (base) => {
    const finalLat = hasFreshGps ? liveReport.lat : base.lat;
    const finalLng = hasFreshGps ? liveReport.lng : base.lng;
    const crossing = findNearestCrossing(finalLat, finalLng);
    return {
      ...base,
      lat: finalLat,
      lng: finalLng,
      isLiveGps: Boolean(hasFreshGps),
      delayMinutes,
      gpsUpdatedAt: liveReport?.updatedAt || null,
      reportNote: liveReport?.note || '',
      crossingPoint: crossing,
    };
  };

  // Check both today's run and yesterday's overnight run (nowMin + 1440)
  let activeNow = null;
  if (nowMin >= firstDep && nowMin <= lastArr) {
    activeNow = nowMin;
  } else if (lastArr >= 1440 && nowMin + 1440 >= firstDep && nowMin + 1440 <= lastArr) {
    activeNow = nowMin + 1440;
  }

  if (offToday && activeNow === null) {
    const startStation = timeline[0].station;
    return attachLiveMeta({
      status: 'OFF_DAY',
      statusLabel: 'Off-Day Today',
      statusLabelBn: 'আজ সাপ্তাহিক ছুটি',
      progressPct: 0,
      lat: startStation?.lat || 23.7322,
      lng: startStation?.lng || 90.4256,
      currentLocationText: `Parked at ${startStation?.name || 'Origin'}`,
      currentLocationTextBn: `${startStation?.nameBn || 'উৎস স্টেশন'}-এ অবস্থানরত`,
      nextStation: startStation,
      etaMinutes: null,
      speedKmh: 0,
      kmCovered: 0,
      timeline,
    });
  }

  if (activeNow !== null) {
    // Find current segment or station halt
    for (let i = 0; i < timeline.length; i++) {
      const stop = timeline[i];
      if (stop.arrMin !== null && stop.depMin !== null && activeNow >= stop.arrMin && activeNow <= stop.depMin) {
        return attachLiveMeta({
          status: 'AT_STATION',
          statusLabel: `Halted at ${stop.station?.name}`,
          statusLabelBn: `${stop.station?.nameBn} স্টেশনে যাত্রাবিরতি`,
          progressPct: Math.round((stop.km / train.distanceKm) * 100),
          lat: stop.station.lat,
          lng: stop.station.lng,
          currentLocationText: `At ${stop.station.name} Platform`,
          currentLocationTextBn: `${stop.station.nameBn} প্ল্যাটফর্মে`,
          currentStopIndex: i,
          nextStation: timeline[i + 1]?.station || stop.station,
          etaMinutes: timeline[i + 1] ? Math.round(timeline[i + 1].arrMin - activeNow) : 0,
          speedKmh: 0,
          kmCovered: stop.km,
          timeline,
        });
      }

      const next = timeline[i + 1];
      if (next && activeNow > stop.depMin && activeNow < next.arrMin) {
        const segDuration = next.arrMin - stop.depMin;
        const segElapsed = activeNow - stop.depMin;
        const t = Math.min(1, Math.max(0, segElapsed / segDuration));
        const { lat, lng, bearingDeg } = interpolateAlongCorridor(train, stop.stationCode, next.stationCode, t);
        const kmCovered = Math.round(stop.km + (next.km - stop.km) * t);
        const segDist = next.km - stop.km;
        const speedKmh = Math.max(42, Math.min(95, Math.round((segDist / segDuration) * 60)));

        return attachLiveMeta({
          status: 'RUNNING',
          statusLabel: `En Route to ${next.station?.name}`,
          statusLabelBn: `${next.station?.nameBn} অভিমুখে চলমান`,
          progressPct: Math.round(((activeNow - firstDep) / totalDuration) * 100),
          lat,
          lng,
          bearingDeg,
          currentLocationText: `Between ${stop.station.name} → ${next.station.name}`,
          currentLocationTextBn: `${stop.station.nameBn} → ${next.station.nameBn} এর মাঝে`,
          currentStopIndex: i,
          prevStation: stop.station,
          nextStation: next.station,
          etaMinutes: Math.max(1, Math.round(next.arrMin - activeNow)),
          speedKmh,
          kmCovered,
          timeline,
        });
      }
    }
  }

  // Not currently running: either Scheduled later today or Arrived
  const startStation = timeline[0].station;
  const endStation = timeline[timeline.length - 1].station;

  if (nowMin < firstDep) {
    return attachLiveMeta({
      status: 'SCHEDULED',
      statusLabel: `Departs in ${formatDurationMinutes(firstDep - nowMin)}`,
      statusLabelBn: `${formatDurationMinutes(firstDep - nowMin)} পর ছাড়বে`,
      progressPct: 0,
      lat: startStation.lat,
      lng: startStation.lng,
      currentLocationText: `Ready at ${startStation.name}`,
      currentLocationTextBn: `${startStation.nameBn} স্টেশনে প্রস্তুত`,
      nextStation: startStation,
      etaMinutes: Math.round(firstDep - nowMin),
      speedKmh: 0,
      kmCovered: 0,
      timeline,
    });
  }

  return attachLiveMeta({
    status: 'ARRIVED',
    statusLabel: `Arrived at ${endStation.name}`,
    statusLabelBn: `${endStation.nameBn} পৌঁছেছে`,
    progressPct: 100,
    lat: endStation.lat,
    lng: endStation.lng,
    currentLocationText: `Completed at ${endStation.name}`,
    currentLocationTextBn: `${endStation.nameBn} স্টেশনে যাত্রা সম্পন্ন`,
    nextStation: endStation,
    etaMinutes: 0,
    speedKmh: 0,
    kmCovered: train.distanceKm,
    timeline,
  });
}
