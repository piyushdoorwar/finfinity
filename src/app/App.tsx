import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { LEVELS } from '../game/rules/levels';
import type { Session } from '../game/session';
import type { Audio } from '../game/view/audio';

export function App({ session, audio }: { session: Session; audio: Audio }) {
  const stage = useRef<HTMLDivElement>(null);
  const hud = useSyncExternalStore(session.subscribe, session.hud);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(audio.muted);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    // The engine loads after the shell, as the design document asks.
    import('../game/scenes/expedition')
      .then(({ startRenderer }) => {
        if (!cancelled) stop = startRenderer(stage.current!, session, audio);
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [session, audio]);

  const over = hud.status !== 'playing';
  const play = (event: MouseEvent<HTMLButtonElement>, level: number) => {
    audio.unlock();
    event.currentTarget.blur();
    session.play(level);
  };
  const hitRate = hud.casts ? Math.round((hud.hits / hud.casts) * 100) : 0;

  return (
    <main>
      <header>
        <span>Score <strong data-testid="score">{hud.score} / {hud.quota}</strong></span>
        <span className={hud.seconds <= 10 && hud.started && !over ? 'urgent' : undefined}>
          Time <strong data-testid="time">{hud.seconds}s</strong>
        </span>
        <div className="buttons">
          <button
            className="quiet"
            aria-pressed={muted}
            onClick={(event) => {
              audio.unlock();
              audio.setMuted(!muted);
              setMuted(!muted);
              event.currentTarget.blur();
            }}
          >
            {muted ? 'Sound off' : 'Sound on'}
          </button>
          <button
            disabled={over || !hud.started}
            onClick={(event) => {
              session.setPaused(!hud.paused);
              event.currentTarget.blur();
            }}
          >
            {hud.paused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </header>
      <progress aria-label="Quota progress" max={hud.quota} value={Math.min(hud.score, hud.quota)} />
      <div className="field">
        <div className="stage" ref={stage} />
        {!hud.started && !failed && (
          <div className="panel title" role="dialog" aria-label="Finfinity">
            <h1>Finfinity</h1>
            <p>{LEVELS[hud.level].hint}</p>
            <ol className="levels">
              {LEVELS.map((level, i) => (
                <li key={level.name}>
                  <button
                    className={i === hud.level ? undefined : 'quiet'}
                    disabled={i > hud.unlocked}
                    aria-label={`Level ${i + 1}: ${level.name}${i > hud.unlocked ? ', locked' : ''}`}
                    onClick={(event) => play(event, i)}
                  >
                    {i + 1}
                  </button>
                </li>
              ))}
            </ol>
            <p className="name">{LEVELS[hud.level].name} · catch {hud.quota} in 60s{hud.best > 0 && ` · best ${hud.best}`}</p>
            <button autoFocus onClick={(event) => play(event, hud.level)}>Play</button>
          </div>
        )}
        {failed && <p className="panel">The game could not load. Reload the page to retry.</p>}
        {hud.paused && !over && <p className="panel">Paused. Press Resume or Esc.</p>}
        {over && (
          <div className="panel" role="dialog" aria-label="Round result">
            <h1>{hud.status === 'cleared' ? 'Cleared!' : 'Out of time'}</h1>
            <dl>
              <div><dt>Score</dt><dd>{hud.score} / {hud.quota}</dd></div>
              <div><dt>Best</dt><dd>{hud.best}</dd></div>
              <div><dt>Casts</dt><dd>{hud.casts}</dd></div>
              <div><dt>Hit rate</dt><dd>{hitRate}%</dd></div>
            </dl>
            <div className="choices">
              {hud.status === 'cleared' && hud.level + 1 < LEVELS.length && (
                <button autoFocus onClick={(event) => play(event, hud.level + 1)}>Next level</button>
              )}
              <button onClick={(event) => play(event, hud.level)}>Play again</button>
              <button className="quiet" onClick={() => session.menu()}>Levels</button>
            </div>
          </div>
        )}
      </div>
      <p className="rotate">Turn your phone sideways for a bigger view.</p>
      <footer>Press in the water, aim, release. Or use ← → and Space. Catches in a row pay more.</footer>
    </main>
  );
}
