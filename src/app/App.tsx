import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { QUOTA } from '../game/rules/config';
import type { Session } from '../game/session';

export function App({ session }: { session: Session }) {
  const stage = useRef<HTMLDivElement>(null);
  const hud = useSyncExternalStore(session.subscribe, session.hud);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    // The engine loads after the shell, as the design document asks.
    import('../game/scenes/expedition')
      .then(({ startRenderer }) => {
        if (!cancelled) stop = startRenderer(stage.current!, session);
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [session]);

  const over = hud.status !== 'playing';
  const hitRate = hud.casts ? Math.round((hud.hits / hud.casts) * 100) : 0;

  return (
    <main>
      <header>
        <span>Score <strong data-testid="score">{hud.score} / {QUOTA}</strong></span>
        <span>Time <strong data-testid="time">{hud.seconds}s</strong></span>
        <button
          disabled={over}
          onClick={(event) => {
            session.setPaused(!hud.paused);
            event.currentTarget.blur();
          }}
        >
          {hud.paused ? 'Resume' : 'Pause'}
        </button>
      </header>
      <div className="field">
        <div className="stage" ref={stage} />
        {failed && <p className="panel">The game could not load. Reload the page to retry.</p>}
        {hud.paused && !over && <p className="panel">Paused. Press Resume or Esc.</p>}
        {over && (
          <div className="panel" role="dialog" aria-label="Round result">
            <h1>{hud.status === 'cleared' ? 'Cleared!' : 'Out of time'}</h1>
            <dl>
              <div><dt>Score</dt><dd>{hud.score} / {QUOTA}</dd></div>
              <div><dt>Casts</dt><dd>{hud.casts}</dd></div>
              <div><dt>Hit rate</dt><dd>{hitRate}%</dd></div>
            </dl>
            <button autoFocus onClick={(event) => { event.currentTarget.blur(); session.restart(); }}>Play again</button>
          </div>
        )}
      </div>
      <footer>Press in the water, aim, release. Or use ← → and Space.</footer>
    </main>
  );
}
