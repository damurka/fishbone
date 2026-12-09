import type { Diagram } from '../types';

interface Props {
  diagrams: Diagram[];
}

export default function StatusBar({ diagrams }: Props) {
  const allCauses = diagrams.flatMap(d => d.categories.flatMap(c => c.causes));
  const easyC = allCauses.filter(c => c.modifiability === 'easy').length;
  const partC = allCauses.filter(c => c.modifiability === 'partial').length;
  const hardC = allCauses.filter(c => c.modifiability === 'hard').length;
  const highC = allCauses.filter(c => c.highImpact).length;
  const critCount = diagrams.filter(d => d.criticalRootCauseId).length;

  return (
    <div className="status-bar">
      <span className="stat">{diagrams.length} fishbone{diagrams.length !== 1 ? 's' : ''}</span>
      <span className="stat">
        <span className="stat-dot" style={{ background: 'var(--easy)' }} />
        Easy <b>{easyC}</b>
      </span>
      <span className="stat">
        <span className="stat-dot" style={{ background: 'var(--partial)' }} />
        Partial <b>{partC}</b>
      </span>
      <span className="stat">
        <span className="stat-dot" style={{ background: 'var(--hard)' }} />
        Hard <b>{hardC}</b>
      </span>
      {highC > 0 && <span className="stat" style={{ color: 'var(--hard)', fontWeight: 600 }}>&#x2B2D; High Impact <b>{highC}</b></span>}
      {critCount > 0 && <span className="crit-tag">&#x2605; {critCount} Critical Root</span>}
    </div>
  );
}
