import type { ReactNode } from 'react';
import { DEFAULT_THEME, TEMPLATES, type Theme, type TemplateName } from './templates';

type Props = { to?: string; from?: string; message?: string; template?: TemplateName; children?: ReactNode };

export function GreetingCard({ to, from, message, template, children }: Props) {
  const theme: Theme = template ? TEMPLATES[template] : DEFAULT_THEME;

  return (
    <article style={{ background: theme.card, color: theme.ink, border: theme.border, borderRadius: 12, padding: 24, textAlign: 'center' }}>
      {theme.emoji && <div aria-hidden="true" style={{ fontSize: 64 }}>{theme.emoji}</div>}
      {theme.headline && <h2>{theme.headline}</h2>}
      {to && <p>Dear {to},</p>}
      {message && <p style={{ whiteSpace: 'pre-wrap' }}>{message}</p>}
      {children}
      {from && <p>from {from}</p>}
    </article>
  );
}
