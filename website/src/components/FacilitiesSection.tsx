import { ArrowUpRight, FileText } from 'lucide-react';
import { facilities } from '../residence/levels';
import { art, visitSpace, type Visit } from '../residence/Residence';
import { byLevel } from '../residence/plan';
import { FACILITY_HIGHLIGHTS } from '../data/luminaProject';

export function FacilitiesSection({ open }: { open: (visit: Visit) => void }) {
  return (
    <section id="facilities" className="pnr-facilities">
      <span className="eyebrow">Shared spaces</span>
      <h2>Life at The Lumina</h2>
      <div className="amenities">
        {facilities.map((f, i) => (
          <article key={f.level}>
            <button onClick={() => open(visitSpace(f.level, f.id))}>
              <img src={art(i)} alt="" loading="lazy" />
              <span className="eyebrow">{byLevel(f.level).label}</span>
              <span className="amenity-text">
                <strong>{f.title}</strong>
                <span>{f.detail}</span>
              </span>
              <span className="amenity-open">
                <ArrowUpRight size={19} />
              </span>
            </button>
            <div>
              <details>
                <summary>Level details</summary>
                <ul>
                  {FACILITY_HIGHLIGHTS[i].details.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </details>
              <a href={byLevel(f.level).planPdfUrl} target="_blank" rel="noreferrer">
                <FileText size={14} /> PDF
              </a>
            </div>
          </article>
        ))}
      </div>
      <small>Concept imagery · Select a space to explore the 3D model.</small>
    </section>
  );
}
