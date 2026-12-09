interface Props {
  zoom: number;
  zoomBy: (factor: number) => void;
  fitView: () => void;
}

export default function ZoomControls({ zoom, zoomBy, fitView }: Props) {
  return (
    <div className="zoom-controls">
      <button className="zoom-btn" onClick={() => zoomBy(1 / 1.25)}>{'−'}</button>
      <span className="zoom-pct">{zoom}%</span>
      <button className="zoom-btn" onClick={() => zoomBy(1.25)}>+</button>
      <div className="zoom-sep" />
      <button className="zoom-btn" onClick={fitView} title="Fit to view">{'⊑'}</button>
    </div>
  );
}
