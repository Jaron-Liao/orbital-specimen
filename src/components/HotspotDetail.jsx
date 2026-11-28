import { HOTSPOTS } from '../data/probe';

export default function HotspotDetail({ activeId, onSelect }) {
  const active = HOTSPOTS.find((hotspot) => hotspot.id === activeId) ?? HOTSPOTS[0];

  return (
    <section className="hotspot-detail" aria-labelledby="hotspot-title">
      <div className="detail-heading">
        <p className="micro-label" id="hotspot-title">
          结构热点 <span>HOTSPOTS</span>
        </p>
        <span className="detail-code">{active.code}</span>
      </div>

      <div className="detail-body" aria-live="polite" aria-atomic="true">
        <span className="detail-number" aria-hidden="true">
          {active.number}
        </span>
        <div>
          <p className="detail-english">{active.english}</p>
          <h3>{active.label}</h3>
          <p className="detail-summary">{active.summary}</p>
          <p className="detail-description">{active.detail}</p>
          <span className="detail-tag">{active.tag}</span>
        </div>
      </div>

      <div className="hotspot-list" role="group" aria-label="选择结构热点">
        {HOTSPOTS.map((hotspot) => (
          <button
            key={hotspot.id}
            type="button"
            className="hotspot-choice"
            aria-pressed={hotspot.id === active.id}
            onClick={() => onSelect(hotspot.id)}
          >
            <span>{hotspot.number}</span>
            {hotspot.label}
          </button>
        ))}
      </div>
    </section>
  );
}
