import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { QR_CARD } from '../../config';

export function QrCard({ link }: { link: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('');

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
      ctx.fillText('Scan to hear my message', QR_CARD.width / 2, QR_CARD.captionY);
    }).catch(console.error);
  }, [link]);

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
    if (!navigator.canShare?.({ files })) return setStatus('Sharing isn’t supported here. Download the image instead.');
    await navigator.share({ files, text: link }).catch(() => {});
  }

  async function copy() {
    await navigator.clipboard.writeText(link);
    setStatus('Link copied');
  }

  return (
    <section className="qr">
      <canvas ref={canvasRef} />
      <button onClick={share}>Share image</button>
      <button onClick={download}>Download image</button>
      <button onClick={copy}>Copy link</button>
      
      {status && <p role="status">{status}</p>}
    </section>
  );
}
