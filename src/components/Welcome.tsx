import type { DiagramAction } from '../types';

interface Props {
  dispatch: React.Dispatch<DiagramAction>;
  onImport: () => void;
}

export default function Welcome({ dispatch, onImport }: Props) {
  return (
    <div className="welcome">
      <div className="welcome-icon">{'⟨⟩'}</div>
      <h2>Fishbone Diagram Editor</h2>
      <p>Create cause-and-effect diagrams to identify and organize root causes using the Ishikawa method.</p>
      <div className="welcome-actions">
        <button className="btn btn-primary" onClick={() => dispatch({ type: 'ADD_DIAGRAM' })}>+ New Fishbone</button>
        <button className="btn" onClick={onImport}>Import</button>
      </div>
    </div>
  );
}
