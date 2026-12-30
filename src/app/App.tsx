import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { POWER_UPS } from '../game/rules/config';
import { LEVELS } from '../game/rules/levels';
import type { PowerUp } from '../game/rules/types';
import { price, type Session } from '../game/session';
import type { Audio } from '../game/view/audio';
import { Intro, introDue } from './Intro';
import { Picture } from './Picture';

export function App({ session, audio }: { session: Session; audio: Audio }) {
  const stage = useRef<HTMLDivElement>(null);
  const hud = useSyncExternalStore(session.subscribe, session.hud);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(audio.muted);
  const [intro, setIntro] = useState(introDue);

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
  const act = (run: () => void) => (event: MouseEvent<HTMLButtonElement>) => {
    audio.unlock();
    event.currentTarget.blur();
    run();
  };
  const level = LEVELS[hud.level];
  const last = hud.level === LEVELS.length - 1;
  const short = Math.max(0, hud.quota - hud.score);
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
        {!hud.started && !failed && !intro && (
          <div className="panel card" role="dialog" aria-label={`Level ${hud.level + 1}: ${level.name}`} key={hud.level}>
            <ol className="dots" aria-hidden="true">
              {LEVELS.map((l, i) => <li key={l.name} className={i < hud.level ? 'done' : i === hud.level ? 'now' : undefined} />)}
            </ol>
            <h1>{hud.level === 0 ? 'Finfinity' : level.name}</h1>
            <p className="name">Level {hud.level + 1} of {LEVELS.length}{hud.level === 0 && ` · ${level.name}`} · 60 seconds</p>
            <ul className="news">
              {level.news.map((item) => (
                <li key={item.title}>
                  <Picture pic={item.pic} />
                  <span><strong>{item.title}</strong>{item.text}</span>
                </li>
              ))}
            </ul>
            {hud.level > 0 && (
              <fieldset className="shop">
                <legend>Shop · for this level only</legend>
                {(Object.keys(POWER_UPS) as PowerUp[]).map((item) => {
                  const on = hud.cart.includes(item);
                  return (
                    <button
                      key={item}
                      className={on ? 'chosen' : 'quiet'}
                      aria-pressed={on}
                      disabled={!on && price([...hud.cart, item]) > hud.bank}
                      onClick={act(() => session.toggle(item))}
                    >
                      <strong>{POWER_UPS[item].name}</strong>
                      <small>{POWER_UPS[item].text}</small>
                      <span>−{POWER_UPS[item].price}</span>
                    </button>
                  );
                })}
              </fieldset>
            )}
            <p className="goal">
              {hud.level === 0 ? `Reach ${hud.quota} points.` : <>You have <strong>{hud.score}</strong>. Reach <strong>{hud.quota}</strong>: {short ? `${short} to go.` : 'already there!'}</>}
            </p>
            <div className="choices">
              <button autoFocus onClick={act(() => session.play())}>Play</button>
              {hud.level > 0 && <button className="quiet" onClick={act(() => session.newRun())}>New game</button>}
            </div>
            {hud.best > 0 && <p className="name">Best total {hud.best}</p>}
          </div>
        )}
        {failed && <p className="panel">The game could not load. Reload the page to retry.</p>}
        {hud.paused && !over && <p className="panel">Paused. Press Resume or Esc.</p>}
        {over && (
          <div className="panel" role="dialog" aria-label="Round result">
            <h1>{hud.status === 'failed' ? 'Out of time' : last ? 'Lake complete!' : 'Cleared!'}</h1>
            <dl>
              <div><dt>Score</dt><dd>{hud.score} / {hud.quota}</dd></div>
              <div><dt>Best total</dt><dd>{hud.best}</dd></div>
              <div><dt>Casts</dt><dd>{hud.casts}</dd></div>
              <div><dt>Hit rate</dt><dd>{hitRate}%</dd></div>
            </dl>
            <div className="choices">
              <button autoFocus onClick={act(() => session.menu())}>
                {hud.status === 'failed' ? 'Try again' : last ? 'Play from the start' : 'Next level'}
              </button>
              {hud.status === 'failed' && hud.level > 0 && <button className="quiet" onClick={act(() => session.newRun())}>New game</button>}
            </div>
          </div>
        )}
      </div>
      <p className="rotate">Turn your phone sideways for a bigger view.</p>
      <footer>Press in the water, aim, release. Or use ← → and Space. Catches in a row pay more.</footer>
      {intro && <Intro onDone={() => setIntro(false)} />}
    </main>
  );
}
