import type { Diagram } from '../types';

interface Props {
  diagrams: Diagram[];
  zoom: number;
  zoomBy: (factor: number) => void;
  fitView: () => void;
}

export default function StatusBar({ diagrams, zoom, zoomBy, fitView }: Props) {
  return (
    <div className="status-bar">
      <div className="legend">
        <span className="legend-label">Modifiability:</span>
        <div className="legend-item"><span className="legend-dot" style={{ background: 'var(--easy)' }} /> Easy</div>
        <div className="legend-item"><span className="legend-dot" style={{ background: 'var(--partial)' }} /> Partial</div>
        <div className="legend-item"><span className="legend-dot" style={{ background: 'var(--hard)' }} /> Hard</div>
      </div>
      <div className="legend-item" style={{ color: 'var(--hard)' }}>&#x2B2D; High Impact</div>
      <div className="legend-item" style={{ color: 'var(--critical)' }}>★ Critical</div>

      <div className="status-spacer" />

      <div className="status-zoom">
        <button className="status-zoom-btn" onClick={() => zoomBy(1 / 1.25)}>{'−'}</button>
        <span className="status-zoom-pct">{zoom}%</span>
        <button className="status-zoom-btn" onClick={() => zoomBy(1.25)}>+</button>
        <div className="status-zoom-sep" />
        <button className="status-zoom-btn" onClick={fitView} title="Fit to view" style={{ fontSize: 11, fontWeight: 600 }}>Fit</button>
      </div>
    </div>
  );
}
