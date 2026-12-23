import {
  CircleCheck,
  CircleAlert,
  LoaderCircle,
  Minus,
  Plus,
  Truck,
} from 'lucide-react';

export const cents = (x: number) =>
  x.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const FREE_DELIVERY = 25;
export const MAX_QTY = 20;

type Item = {
  sku: string;
  name: string;
  note: string;
  price: number;
  tag?: string;
};

export function OrderMenu({
  items,
  qtys,
  onChange,
}: {
  items: Item[];
  qtys: number[];
  onChange?: (next: number[]) => void;
}) {
  const step = (i: number, by: number) => {
    const next = items.map((_, j) => qtys[j] ?? 0);
    next[i] = Math.min(MAX_QTY, Math.max(0, next[i]! + by));
    onChange?.(next);
  };
  return (
    <section className="menu" aria-label="Menu">
      <header className="menuHead">
        <div>
          <b>Larch &amp; Ember</b>
          <small>Specialty coffee · Bakery</small>
        </div>
        <span>Open · until 6 pm</span>
      </header>
      <ul>
        {items.map((item, i) => {
          const qty = qtys[i] ?? 0;
          return (
            <li
              key={item.sku}
              className={qty > 0 ? 'menuItem picked' : 'menuItem'}
              data-sku={item.sku}
            >
              <div className="menuText">
                <div className="menuName">
                  <b>{item.name}</b>
                  {item.tag && <span className="menuTag">{item.tag}</span>}
                </div>
                <p>{item.note}</p>
              </div>
              <span className="menuPrice">{cents(item.price)}</span>
              <div
                className="stepper"
                role="group"
                aria-label={item.name + ' quantity'}
              >
                <button
                  aria-label={'Remove ' + item.name}
                  disabled={!onChange || qty <= 0}
                  onClick={() => step(i, -1)}
                >
                  <Minus size={14} strokeWidth={2.2} />
                </button>
                <output aria-live="polite" aria-label={item.name + ' count'}>
                  {qty}
                </output>
                <button
                  aria-label={'Add ' + item.name}
                  disabled={!onChange || qty >= MAX_QTY}
                  onClick={() => step(i, 1)}
                >
                  <Plus size={14} strokeWidth={2.2} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function OrderSummary({
  count,
  subtotal,
  delivery,
  fee,
  freeLeft,
  carrier,
  total,
  status,
  orderId,
  eta,
  paid,
  error,
  onSubmit,
  onReset,
}: {
  count: number;
  subtotal: number;
  delivery: boolean;
  fee: number;
  freeLeft: number;
  carrier: number;
  total: number;
  status: 'idle' | 'submitting' | 'confirmed' | 'error';
  orderId: string;
  eta: string;
  paid: number;
  error: string;
  onSubmit?: () => void;
  onReset?: () => void;
}) {
  if (status === 'confirmed')
    return (
      <section className="ticket confirmed" aria-label="Order receipt">
        <div className="ticketDone">
          <CircleCheck size={22} />
          <div>
            <b>Order confirmed</b>
            <small>{eta}</small>
          </div>
        </div>
        <dl className="ticketRows">
          <div>
            <dt>Order</dt>
            <dd className="ticketId">#{orderId}</dd>
          </div>
          <div className="ticketTotal">
            <dt>Paid</dt>
            <dd>{cents(paid)}</dd>
          </div>
        </dl>
        <button
          className="ticketSecondary"
          disabled={!onReset}
          onClick={() => onReset?.()}
        >
          Edit order
        </button>
      </section>
    );
  const busy = status === 'submitting';
  const progress = Math.min(1, subtotal / FREE_DELIVERY);
  return (
    <section className="ticket" aria-label="Order summary">
      <dl className="ticketRows">
        <div>
          <dt>
            Subtotal · {count} {count === 1 ? 'item' : 'items'}
          </dt>
          <dd className="ticketSubtotal">{cents(subtotal)}</dd>
        </div>
        <div>
          <dt>{delivery ? 'Delivery' : 'Pickup'}</dt>
          <dd className="ticketFee">{fee > 0 ? cents(fee) : 'Free'}</dd>
        </div>
        {carrier > 0 && (
          <div>
            <dt>Insulated carrier</dt>
            <dd>{cents(carrier)}</dd>
          </div>
        )}
        {delivery && (
          <div className="ticketFree" data-unlocked={freeLeft <= 0}>
            <span>
              <Truck size={13} />
              {freeLeft > 0
                ? 'Add ' + cents(freeLeft) + ' more for free delivery'
                : 'Free delivery unlocked'}
            </span>
            <i>
              <i style={{ width: progress * 100 + '%' }} />
            </i>
          </div>
        )}
        <div className="ticketTotal">
          <dt>Total</dt>
          <dd>{cents(total)}</dd>
        </div>
      </dl>
      {status === 'error' && error && (
        <p className="ticketError" role="alert">
          <CircleAlert size={14} />
          {error}
        </p>
      )}
      <button
        className="primary ticketSubmit"
        disabled={!onSubmit || busy || count === 0}
        aria-busy={busy}
        onClick={() => onSubmit?.()}
      >
        {busy ? (
          <>
            <LoaderCircle className="animate-spin" size={15} /> Placing order…
          </>
        ) : count === 0 ? (
          'Add an item to order'
        ) : (
          'Place order · ' + cents(total)
        )}
      </button>
    </section>
  );
}
