export type FeedbackTone = 'neutral' | 'correct' | 'incorrect';

interface FeedbackBannerProps {
  tone: FeedbackTone;
  className?: string;
  children: React.ReactNode;
}

/** A status banner; the check or cross icon is drawn by CSS, so the text stays exactly the children. */
export function FeedbackBanner({ tone, className, children }: FeedbackBannerProps): React.JSX.Element {
  const classes = ['feedback', `feedback-${tone}`, className].filter(Boolean).join(' ');
  return (
    <div role="status" className={classes}>
      {children}
    </div>
  );
}
