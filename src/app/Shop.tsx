import type { MouseEvent } from 'react';
import { POWER_UPS } from '../game/rules/config';
import type { PowerUp } from '../game/rules/types';
import { price, type Hud } from '../game/session';
import { Picture } from './Picture';

type Press = (event: MouseEvent<HTMLButtonElement>) => void;

/** Spec 010: the tackle stall shown before a level. */
export function Shop({ hud, onToggle }: { hud: Hud; onToggle: (item: PowerUp) => Press }) {
  const { cart, bank } = hud;
  return (
    <section className="shop" aria-label="Tackle shop">
      <div className="awning" aria-hidden="true" />
      <header>
        <h2>Tackle shop <small>for this level only</small></h2>
        <p className={`cart${cart.length ? ' full' : ''}`} data-testid="cart" aria-live="polite">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 4h3l2.6 11h10.6L21 7.5H6" />
            <circle cx="9" cy="19.5" r="1.6" />
            <circle cx="17" cy="19.5" r="1.6" />
          </svg>
          {cart.length ? <><b key={cart.length}>{cart.length}</b><span>−{price(cart)}</span></> : <span>Empty</span>}
        </p>
      </header>
      <div className="goods">
        {(Object.keys(POWER_UPS) as PowerUp[]).map((item) => {
          const on = cart.includes(item);
          const { name, text, price: cost } = POWER_UPS[item];
          return (
            <button key={item} aria-pressed={on} disabled={!on && price([...cart, item]) > bank} onClick={onToggle(item)}>
              <Picture pic={item} />
              <span className="tag">{on ? <>✓<span> In cart</span></> : cost}</span>
              <strong>{name}</strong>
              <small>{text}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}
