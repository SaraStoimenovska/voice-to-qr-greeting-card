import { useEffect, useState, type CSSProperties } from 'react';
import { getMessage } from '../../lib/message';
import { GreetingCard } from '../../shared/GreetingCard';
import { DEFAULT_THEME, TEMPLATES } from '../../shared/templates';
import { AudioPlayer } from '../../shared/AudioPlayer';

type Message = Awaited<ReturnType<typeof getMessage>>;

export function ViewPage({ id }: { id: string }) {
  const [data, setData] = useState<Message | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getMessage(id)
      .then(result => { if (!cancelled) setData(result); })
      .catch(err => {
        console.error(err);
        if (!cancelled) setError('This message could not be loaded.');
      });
    return () => { cancelled = true; };
  }, [id]);

  const theme = data?.template ? TEMPLATES[data.template] : DEFAULT_THEME;

  return (
    <main className="page" style={{ background: theme.page, color: theme.onPage, '--accent': theme.accent } as CSSProperties}>
      <div className="container">
        {error ? <p role="alert">{error}</p> : !data ? <p>Loading…</p> : (
          <GreetingCard to={data.to} from={data.from} message={data.message} template={data.template}>
            <AudioPlayer source={data.audioUrl} />
          </GreetingCard>
        )}

        <a className="make" href={location.pathname}>Make your own</a>
      </div>
    </main>
  );
}
