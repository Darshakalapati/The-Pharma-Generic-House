'use client';

import * as React from 'react';
import jsQR from 'jsqr';
import { X } from 'lucide-react';

/**
 * Full-screen camera that reads a card's QR. Uses the phone's back camera;
 * every frame goes through jsQR (works in Safari and Chrome alike, unlike the
 * BarcodeDetector API, which iPhones don't have).
 */
export function LoyaltyScanner({
  onResult,
  onClose,
}: {
  onResult: (text: string) => void;
  onClose: () => void;
}) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [error, setError] = React.useState<string | null>(null);
  const doneRef = React.useRef(false);

  React.useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let cancelled = false;

    const tick = () => {
      if (cancelled || doneRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        // Scan a downscaled frame: plenty for a QR held up to the camera, and
        // keeps older shop phones smooth.
        const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
        const w = Math.round(video.videoWidth * scale);
        const h = Math.round(video.videoHeight * scale);
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, w, h);
          const img = ctx.getImageData(0, 0, w, h);
          const code = jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
          if (code?.data) {
            doneRef.current = true;
            if (navigator.vibrate) navigator.vibrate(60);
            onResult(code.data);
            return;
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) return;
        const video = videoRef.current!;
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        await video.play();
        raf = requestAnimationFrame(tick);
      } catch {
        setError(
          'Camera not available. Allow camera access for this site, or search by phone number instead.'
        );
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onResult]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <p className="text-sm font-medium">Scan the customer&apos;s card</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close scanner"
          className="grid h-10 w-10 place-items-center rounded-full bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="relative flex-1">
        <video ref={videoRef} muted className="absolute inset-0 h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="h-60 w-60 rounded-3xl border-2 border-white/80" />
        </div>
        {error && (
          <div className="absolute inset-x-4 top-4 rounded-xl bg-white p-4 text-sm text-brand-ink">
            {error}
          </div>
        )}
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
