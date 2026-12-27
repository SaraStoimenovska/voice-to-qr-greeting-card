import { useEffect, useRef } from 'react';
import { COMPACT_WIDGET_BELOW } from '../../config';

declare global {
  interface Window {
    turnstile?: {
      render: (element: HTMLElement, options: Record<string, unknown>) => string;
      remove: (widgetId: string) => void;
    };
  }
}

export function Turnstile({ onToken }: { onToken: (token: string) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let widgetId: string | undefined;
    const render = () => {
      widgetId = window.turnstile!.render(boxRef.current!, {
        sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
        size: window.innerWidth < COMPACT_WIDGET_BELOW ? 'compact' : 'flexible',
        callback: onToken,
        'expired-callback': () => onToken(''),
        'error-callback': () => onToken(''),
      });
    };

    let script = document.querySelector<HTMLScriptElement>('#turnstile-script');
    if (!script) {
      script = document.createElement('script');
      script.id = 'turnstile-script';
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      document.head.append(script);
    }
    if (window.turnstile) render();
    else script.addEventListener('load', render);

    return () => {
      script.removeEventListener('load', render);
      if (widgetId) window.turnstile?.remove(widgetId);
      onToken('');
    };
  }, [onToken]);

  return <div ref={boxRef} style={{ justifySelf: 'stretch', minHeight: 65 }} />;
}
