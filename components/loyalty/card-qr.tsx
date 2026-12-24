'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { NAME_FONT } from './styles';

/**
 * The card's QR code: a small one on the passbook, and the same code full
 * screen when it is tapped, so it is easy to scan at the counter.
 *
 * The code is drawn by the server (lib/qr.ts) and handed over as SVG; it
 * stays black on white whatever the card's colours, because that is what a
 * scanner reads best.
 */
export function CardQr({
  svg,
  name,
  strings,
}: {
  /** The QR code as an SVG string from qrSvg(). */
  svg: string;
  name: string;
  strings: { enlarge: string; showAtCounter: string; close: string };
}) {
  const dialog = React.useRef<HTMLDialogElement>(null);

  const open = () => {
    const el = dialog.current;
    if (!el || el.open) return;
    if (typeof el.showModal === 'function') el.showModal();
    else el.setAttribute('open', '');
  };
  const close = () => {
    const el = dialog.current;
    if (!el) return;
    if (typeof el.close === 'function') el.close();
    else el.removeAttribute('open');
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={strings.enlarge}
        className="shrink-0 rounded-[0.875rem] bg-white p-2 active:opacity-90"
      >
        <span
          aria-hidden
          className="block h-[5.5rem] w-[5.5rem] min-[360px]:h-[6.75rem] min-[360px]:w-[6.75rem] [&_svg]:h-full [&_svg]:w-full"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </button>

      <dialog
        ref={dialog}
        aria-label={strings.showAtCounter}
        className="card-qr-dialog m-0 h-[100dvh] max-h-none w-screen max-w-none border-0 bg-white p-0 text-plum-deep backdrop:bg-white"
      >
        <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center gap-6 px-6 py-10 text-center">
          <p className="break-words text-balance font-serif text-[1.75rem] font-medium leading-tight tracking-[-0.02em]" style={NAME_FONT}>
            {name}
          </p>
          <div
            role="img"
            aria-label={strings.showAtCounter}
            className="aspect-square w-full max-w-[min(20rem,60dvh)] [&_svg]:h-full [&_svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
          <p className="text-[1.0625rem] font-medium">{strings.showAtCounter}</p>
          <button
            type="button"
            onClick={close}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-plum px-6 text-[1rem] font-semibold text-bg active:bg-plum-deep"
          >
            <X className="h-4 w-4" aria-hidden /> {strings.close}
          </button>
        </div>
      </dialog>
    </>
  );
}
