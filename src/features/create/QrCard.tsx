import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';

export function QrCard({ link }: { link: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const card = canvasRef.current!;
    const qr = document.createElement('canvas');
    QRCode.toCanvas(qr, link, { width: 520, margin: 1 }).then(() => {
      card.width = 600;
      card.height = 680;
      const ctx = card.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, 600, 680);
      ctx.drawImage(qr, 40, 40, 520, 520);
      ctx.fillStyle = '#1c2540';
      ctx.font = '600 32px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('Scan to hear my message', 300, 630);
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
