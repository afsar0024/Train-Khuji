import React from 'react';
import {
  X,
  Train,
  Clock,
  MapPin,
  CalendarOff,
  Ticket,
  MessageSquare,
  ExternalLink,
  Box,
  Gauge,
} from 'lucide-react';
import { STATIONS } from '../data/stations';
import { formatTime12h } from '../utils/trainTracker';

export default function TrainDetailModal({ train, onClose, onOpen3D, lang }) {
  if (!train) return null;

  const { live } = train;
  const origin = STATIONS[train.stops[0].stationCode];
  const dest = STATIONS[train.stops[train.stops.length - 1].stationCode];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="modal-badges">
              <span className="badge badge-num">#{train.number}</span>
              <span className="badge badge-type">{train.type}</span>
              <span className="badge badge-zone">{train.zone} Zone</span>
              <span className={`badge status-pill ${live.status.toLowerCase()}`}>
                {lang === 'bn' ? live.statusLabelBn : live.statusLabel}
              </span>
            </div>
            <h2 className="modal-title">
              {lang === 'bn' ? train.nameBn : train.name}
              <span className="modal-subtitle">
                {lang === 'bn' ? origin?.nameBn : origin?.name} → {lang === 'bn' ? dest?.nameBn : dest?.name}
              </span>
            </h2>
          </div>

          <div className="modal-actions">
            <button className="btn-3d" onClick={() => onOpen3D(train)}>
              <Box size={16} />
              <span>{lang === 'bn' ? '3D ট্রেন দেখুন' : '3D Train View'}</span>
            </button>
            <button className="btn-close" onClick={onClose} aria-label="Close">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {/* Live Location Banner */}
          <div className="live-banner">
            <div className="live-banner-item">
              <MapPin size={18} className="text-emerald" />
              <div>
                <div className="label">{lang === 'bn' ? 'বর্তমান অবস্থান (আনুমানিক)' : 'Estimated Live Location'}</div>
                <div className="val">{lang === 'bn' ? live.currentLocationTextBn : live.currentLocationText}</div>
              </div>
            </div>
            <div className="live-banner-item">
              <Gauge size={18} className="text-sky" />
              <div>
                <div className="label">{lang === 'bn' ? 'গতি ও দূরত্ব' : 'Speed & Distance'}</div>
                <div className="val">
                  {live.speedKmh > 0 ? `~${live.speedKmh} km/h` : '0 km/h'} • {live.kmCovered} / {train.distanceKm} km
                </div>
              </div>
            </div>
            <div className="live-banner-item">
              <Clock size={18} className="text-amber" />
              <div>
                <div className="label">{lang === 'bn' ? 'মোট সময়' : 'Journey Time'}</div>
                <div className="val">{train.duration} ({live.progressPct}%)</div>
              </div>
            </div>
            <div className="live-banner-item">
              <CalendarOff size={18} className="text-rose" />
              <div>
                <div className="label">{lang === 'bn' ? 'সাপ্তাহিক বন্ধ' : 'Off-Day'}</div>
                <div className="val">{train.offDay}</div>
              </div>
            </div>
          </div>

          <div className="modal-grid">
            {/* Station-by-Station Timetable */}
            <div className="timetable-section">
              <h3>
                <Train size={16} />
                <span>{lang === 'bn' ? 'স্টেশন ও সময়সূচী' : 'Full Route & Station Timetable'}</span>
              </h3>
              <div className="timeline-list">
                {train.stops.map((stop, idx) => {
                  const st = STATIONS[stop.stationCode];
                  const isCurrent = live.currentStopIndex === idx && live.status === 'AT_STATION';
                  const isPassed =
                    live.status === 'ARRIVED' ||
                    (live.currentStopIndex !== undefined && idx <= live.currentStopIndex && live.status === 'RUNNING');

                  return (
                    <div
                      key={stop.stationCode}
                      className={`timeline-row ${isCurrent ? 'current' : ''} ${isPassed ? 'passed' : ''}`}
                    >
                      <div className="timeline-dot-col">
                        <span className="tl-dot" />
                        {idx < train.stops.length - 1 && <span className="tl-line" />}
                      </div>
                      <div className="tl-station">
                        <div className="tl-name">
                          {lang === 'bn' ? st?.nameBn : st?.name}
                          <span className="tl-code">{stop.stationCode}</span>
                        </div>
                        <div className="tl-meta">
                          {stop.km} km {stop.halt > 0 ? `• Halt: ${stop.halt}m` : ''}
                        </div>
                      </div>
                      <div className="tl-times">
                        <div>
                          <span className="t-lbl">Arr:</span>{' '}
                          <strong>{formatTime12h(stop.arrival)}</strong>
                        </div>
                        <div>
                          <span className="t-lbl">Dep:</span>{' '}
                          <strong>{formatTime12h(stop.departure)}</strong>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Fares, Rake & Official SMS Tracking */}
            <div className="info-sidebar">
              <div className="info-box">
                <h4>
                  <Ticket size={15} />
                  <span>{lang === 'bn' ? 'আসন ও ভাড়ার তালিকা (BDT)' : 'Ticket Classes & Fares (BDT)'}</span>
                </h4>
                <div className="fare-list">
                  {Object.entries(train.fares).map(([cls, price]) => (
                    <div key={cls} className="fare-row">
                      <span>{cls.replace('_', ' ')}</span>
                      <strong>৳ {price}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="info-box">
                <h4>{lang === 'bn' ? 'ট্রেন ও ইঞ্জিন তথ্য' : 'Rake & Locomotive Specs'}</h4>
                <div className="spec-item">
                  <span>{lang === 'bn' ? 'কোচের ধরন' : 'Rake Type'}:</span>
                  <strong>{train.rakeType}</strong>
                </div>
                <div className="spec-item">
                  <span>{lang === 'bn' ? 'ইঞ্জিন' : 'Locomotive'}:</span>
                  <strong>{train.locomotive}</strong>
                </div>
                <div className="spec-item">
                  <span>{lang === 'bn' ? 'দিক' : 'Direction'}:</span>
                  <strong>{train.direction}</strong>
                </div>
              </div>

              <div className="info-box sms-box">
                <h4>
                  <MessageSquare size={15} />
                  <span>{lang === 'bn' ? 'অফিসিয়াল লাইভ ট্র্যাকিং (SMS)' : 'Official Live GPS via SMS'}</span>
                </h4>
                <p className="sms-desc">
                  {lang === 'bn'
                    ? 'বাংলাদেশ রেলওয়ের অফিসিয়াল লাইভ লোকেশন পেতে আপনার মোবাইল থেকে মেসেজ করুন:'
                    : 'Get official Bangladesh Railway live GPS coordinates via SMS from any BD mobile:'}
                </p>
                <div className="sms-code-box">
                  <code>TR {train.smsCode}</code> → <strong>16318</strong>
                </div>
                <a
                  href="https://eticket.railway.gov.bd/"
                  target="_blank"
                  rel="noreferrer"
                  className="eticket-link"
                >
                  <span>{lang === 'bn' ? 'ই-টিকিট কিনুন (eticket.railway.gov.bd)' : 'Book Official Ticket (eticket.railway.gov.bd)'}</span>
                  <ExternalLink size={14} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
