import { useEffect, useRef } from 'react';

export interface HeaderScore {
  correct: number;
  total: number;
}

interface PracticeHeaderProps {
  title: string;
  score?: HeaderScore;
  streak?: number;
}

/** The practice title with an optional score ring, score text and streak chip. */
export function PracticeHeader({ title, score, streak }: PracticeHeaderProps): React.JSX.Element {
  const previous = useRef(streak ?? 0);
  const bumped = streak !== undefined && streak > previous.current;
  useEffect(() => {
    previous.current = streak ?? 0;
  }, [streak]);

  const ratio = score && score.total > 0 ? score.correct / score.total : 0;

  return (
    <header className="practice-header">
      <h2>{title}</h2>
      {score && (
        <div className="practice-progress">
          <div className="score-ring" aria-hidden="true" style={{ '--ratio': ratio } as React.CSSProperties} />
          <p className="practice-score">Aciertos: {score.correct} de {score.total}</p>
          {streak !== undefined && (
            <span className={bumped ? 'streak is-bumped' : 'streak'}>Racha: {streak}</span>
          )}
        </div>
      )}
    </header>
  );
}
