import { Plane } from 'lucide-react';

const rows = [1, 2, 3, 4, 5];
const letters = ['A', 'B', null, 'C', 'D'] as const;
const badge: Record<number, string> = { 1: 'Front', 3: 'Exit' };

export function seatInfo(seat: string) {
  const row = Number(seat.slice(0, -1));
  const letter = seat.slice(-1);
  const place = letter === 'A' || letter === 'D' ? 'Window' : 'Aisle';
  const perk =
    row === 1
      ? 'Front row · first off'
      : row === 3
        ? 'Exit row · extra legroom'
        : 'Standard pitch';
  return { place, perk };
}

export default function SeatMap({
  seat,
  taken,
  bag,
  flex,
  quote,
  onSelect,
}: {
  seat: string;
  taken: string[];
  bag: boolean;
  flex: boolean;
  quote: string;
  onSelect?: (seat: string) => void;
}) {
  const info = seatInfo(seat);
  const extras = [bag && 'Bag', flex && 'Flex'].filter(Boolean).join(' · ');
  const pending = quote.endsWith('…');
  const priced = quote.startsWith('$');
  return (
    <section className="seats" aria-label="Seat picker">
      <div className="pass">
        <div className="passRoute">
          <b>SFO</b>
          <span>
            <Plane size={15} />
          </span>
          <b>JFK</b>
          <small>IU 204 · 08:15</small>
        </div>
        <dl className="passFields">
          <div>
            <dt>Seat</dt>
            <dd className="passSeat">{seat}</dd>
          </div>
          <div>
            <dt>{info.place}</dt>
            <dd>{info.perk}</dd>
          </div>
          <div>
            <dt>Extras</dt>
            <dd>{extras || 'None'}</dd>
          </div>
        </dl>
        <p
          className={
            'passQuote' + (pending ? ' pending' : priced ? ' priced' : '')
          }
          aria-live="polite"
        >
          <i />
          {quote}
        </p>
      </div>
      <div className="cabin" role="group" aria-label="Cabin seat map">
        <span />
        {rows.map((row) => (
          <span key={row} className="cabinRow">
            {row}
            {badge[row] && <em>{badge[row]}</em>}
          </span>
        ))}
        {letters.map((letter, i) =>
          letter === null ? (
            <span key={'aisle' + i} className="cabinAisle">
              Aisle
            </span>
          ) : (
            [
              <span key={letter} className="cabinLetter">
                {letter}
              </span>,
              ...rows.map((row) => {
                const id = row + letter;
                const busy = taken.includes(id);
                const chosen = id === seat;
                const place =
                  letter === 'A' || letter === 'D' ? 'window' : 'aisle';
                return (
                  <button
                    key={id}
                    type="button"
                    className={'seat' + (busy ? ' taken' : '')}
                    aria-pressed={chosen}
                    aria-label={
                      'Seat ' +
                      id +
                      ', ' +
                      place +
                      (busy ? ', taken' : chosen ? ', selected' : ', available')
                    }
                    disabled={busy || !onSelect}
                    onClick={() => onSelect?.(id)}
                  >
                    {chosen ? id : ''}
                  </button>
                );
              }),
            ]
          ),
        )}
      </div>
    </section>
  );
}
