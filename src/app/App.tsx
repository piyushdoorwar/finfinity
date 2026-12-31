import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { MISS_SECONDS, POWER_UPS } from '../game/rules/config';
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
        if (cancelled) return;
        const renderer = startRenderer(stage.current!, session, audio);
        stop = renderer.stop;
        return renderer.ready;
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      stop?.();
    };
    // Each shape of lake is painted afresh.
  }, [session, audio, hud.layout]);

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

  const playing = hud.started && !over;
  const over_ = hud.score - hud.quota;

  return (
    <main>
      <div className="stage" ref={stage} />
      <div className="hud">
        <div className="chip score">
          <span data-testid="score"><strong>{hud.score}</strong> <small>of {hud.quota}</small></span>
          <progress aria-label="Quota progress" max={hud.quota} value={Math.min(hud.score, hud.quota)} />
        </div>
        <div className={`chip time${playing && hud.seconds <= 10 ? ' urgent' : ''}`}>
          <strong data-testid="time" aria-label={`${hud.seconds} seconds left`}>{hud.seconds}</strong>
          {playing && hud.misses > 0 && <span className="lost" key={hud.misses} data-testid="lost">−{MISS_SECONDS}s</span>}
        </div>
        <button
          className="round sound"
          aria-pressed={muted}
          aria-label={muted ? 'Sound off' : 'Sound on'}
          onClick={(event) => {
            audio.unlock();
            audio.setMuted(!muted);
            setMuted(!muted);
            event.currentTarget.blur();
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4z" />
            <path className="line" d={muted ? 'M16 9l6 6M22 9l-6 6' : 'M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12'} />
          </svg>
        </button>
        <button
          className="round pause"
          aria-label={hud.paused ? 'Resume' : 'Pause'}
          disabled={!playing}
          onClick={(event) => {
            session.setPaused(!hud.paused);
            event.currentTarget.blur();
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={hud.paused ? 'M7 5l12 7-12 7z' : 'M7 5h4v14H7zM13 5h4v14h-4z'} /></svg>
        </button>
        {playing && hud.streak > 1 && <div className="chip streak" key={hud.streak}>{hud.streak} in a row</div>}
      </div>
        {!hud.started && !failed && !intro && (
          <div className="sheet" role="dialog" aria-label={`Level ${hud.level + 1}: ${level.name}`} key={hud.level}>
            <p className="lab">Level {hud.level + 1} of {LEVELS.length} · 60 seconds{hud.best > 0 && ` · best ${hud.best}`}</p>
            <h1>{hud.level === 0 ? 'Finfinity' : level.name}</h1>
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
                <legend className="lab">Shop · for this level only</legend>
                {(Object.keys(POWER_UPS) as PowerUp[]).map((item) => {
                  const on = hud.cart.includes(item);
                  return (
                    <button
                      key={item}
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
            <div className="foot">
              <p className="goal">
                {hud.level === 0 ? <span>Reach <strong>{hud.quota}</strong> points.</span> : <><span>You have <strong>{hud.score}</strong></span><span>{short ? <>Target <strong>{hud.quota}</strong></> : 'Target already met'}</span></>}
              </p>
              <button className="go" autoFocus onClick={act(() => session.play())}>Play</button>
              {hud.level > 0 && <button className="link" onClick={act(() => session.newRun())}>New game</button>}
            </div>
          </div>
        )}
        {failed && <p className="toast">The game could not load. Reload the page to retry.</p>}
        {hud.paused && !over && <p className="toast">Paused. Press play or Esc.</p>}
        {over && (
          <div className="result" role="dialog" aria-label="Round result">
            <p className="lab">{hud.status === 'failed' ? 'Out of time' : last ? 'Lake complete!' : `Level ${hud.level + 1} cleared`}</p>
            <p className="big">{hud.score}</p>
            <p>
              {hud.status === 'failed'
                ? `${-over_} short of ${hud.quota}.`
                : last ? 'You finished all ten levels.' : `${over_} over the target. That is your head start.`}
            </p>
            <dl>
              <div><dt>Casts</dt><dd>{hud.casts}</dd></div>
              <div><dt>Hit rate</dt><dd>{hitRate}%</dd></div>
              <div><dt>Best streak</dt><dd>{hud.bestStreak}</dd></div>
            </dl>
            <button className="go" autoFocus onClick={act(() => session.menu())}>
              {hud.status === 'failed' ? 'Try again' : last ? 'Play from the start' : 'Next level'}
            </button>
            {hud.status === 'failed' && hud.level > 0 && <button className="link" onClick={act(() => session.newRun())}>New game</button>}
          </div>
        )}
      {intro && <Intro onDone={() => setIntro(false)} />}
    </main>
  );
}
