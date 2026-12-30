import type { TravelPayload } from '../visualizer-types';

/** What travels, drawn around the point 0, 0 (09-animation-spec.md, section 3). */
export function PayloadShape({ payload }: { payload: TravelPayload }) {
  switch (payload) {
    case 'request':
      return <path d="M -13 -11 L 15 0 L -13 11 L -6 0 Z" className="fill-text" />;
    case 'layer':
      return <path d="M -26 -6 h 52 v 12 h -52 Z" className="fill-image" />;
    case 'packet':
      return <path d="M -9 -9 h 18 v 18 h -18 Z" className="fill-network" />;
    case 'signal':
      return <path d="M 0 -14 L 14 0 L 0 14 L -14 0 Z" className="fill-warning" />;
    case 'file':
      return <path d="M -10 -14 h 13 l 7 7 v 21 h -20 Z" className="fill-text" />;
  }
}

/** A cross marks where something was lost. */
export function LostMark() {
  return <path d="M -12 -12 L 12 12 M 12 -12 L -12 12" strokeWidth={5} className="stroke-error" />;
}
