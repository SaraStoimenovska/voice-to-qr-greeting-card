import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { QR_CARD } from '../../config';
import { useText } from '../../i18n/context';

export function QrCard({ link }: { link: string }) {
  const { t } = useText();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'link_copied' | 'sharing_not_supported' | ''>('');

  useEffect(() => {
    const card = canvasRef.current!;
    const qr = document.createElement('canvas');
    QRCode.toCanvas(qr, link, { width: QR_CARD.qrSize, margin: 1 }).then(() => {
      card.width = QR_CARD.width;
      card.height = QR_CARD.height;
      const ctx = card.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, QR_CARD.width, QR_CARD.height);
      ctx.drawImage(qr, QR_CARD.padding, QR_CARD.padding, QR_CARD.qrSize, QR_CARD.qrSize);
      ctx.fillStyle = '#1c2540';
      ctx.font = '600 32px system-ui';
      ctx.textAlign = 'center';
      // the last argument squeezes long captions to fit the card
      ctx.fillText(t.scan_caption, QR_CARD.width / 2, QR_CARD.captionY, QR_CARD.qrSize);
    }).catch(console.error);
  }, [link, t]);

  const getFile = () => new Promise<File>(resolve =>
    canvasRef.current!.toBlob(blob => resolve(new File([blob!], 'voice-message.png', { type: 'image/png' }))));

  async function download() {
    const url = URL.createObjectURL(await getFile());
    const a = document.createElement('a');
    a.href = url;
    a.download = 'voice-message.png';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function share() {
    const files = [await getFile()];
    if (!navigator.canShare?.({ files })) return setStatus('sharing_not_supported');
    await navigator.share({ files, text: link }).catch(() => {});
  }

  async function copy() {
    await navigator.clipboard.writeText(link);
    setStatus('link_copied');
  }

  return (
    <section className="qr">
      <canvas ref={canvasRef} />
      <button onClick={share}>{t.share}</button>
      <button onClick={download}>{t.download}</button>
      <button onClick={copy}>{t.copy_link}</button>
      {status && <p role="status">{t[status]}</p>}
    </section>
  );
}
