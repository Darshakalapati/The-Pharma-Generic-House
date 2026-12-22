import QRCode from 'qrcode';

/**
 * A QR code as an inline SVG string. Server only (the qrcode package is
 * rendered at request time, so no QR library ships to the customer's phone).
 */
export async function qrSvg(
  text: string,
  opts: { dark?: string; light?: string; margin?: number } = {}
): Promise<string> {
  return QRCode.toString(text, {
    type: 'svg',
    errorCorrectionLevel: 'M',
    margin: opts.margin ?? 1,
    color: { dark: opts.dark ?? '#1F1A1F', light: opts.light ?? '#FFFFFF' },
  });
}
