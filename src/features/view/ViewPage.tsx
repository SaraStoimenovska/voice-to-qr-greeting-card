import { useEffect, useState, type CSSProperties } from 'react';
import { getMessage } from '../../lib/message';
import { GreetingCard } from '../../shared/GreetingCard';
import { AudioPlayer } from '../../shared/AudioPlayer';
import { DEFAULT_THEME, TEMPLATES } from '../../shared/templates';
import { useText } from '../../i18n/context';
import { LanguageProvider } from '../../i18n/LanguageProvider';

type Message = Awaited<ReturnType<typeof getMessage>>;

function MakeYourOwn() {
  const { t } = useText();
  return <a className="make" href={location.pathname}>{t.make_your_own}</a>;
}

export function ViewPage({ id }: { id: string }) {
  const { t } = useText();
  const [data, setData] = useState<Message | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getMessage(id)
      .then(result => { if (!cancelled) setData(result); })
      .catch(err => {
        console.error(err);
        if (!cancelled) setFailed(true);
      });
    return () => { cancelled = true; };
  }, [id]);

  const theme = data?.template ? TEMPLATES[data.template] : DEFAULT_THEME;

  return (
    <main className="page" style={{ background: theme.page, color: theme.onPage, '--accent': theme.accent } as CSSProperties}>
      <div className="container">
        {!data ? (
          <>
            {failed ? <p role="alert">{t.message_not_loaded}</p> : <p>{t.loading}</p>}
            {failed && <MakeYourOwn />}
          </>
        ) : (
          // the recipient sees the sender's language
          <LanguageProvider initial={data.language}>
            <div className="container">
              <GreetingCard to={data.to} from={data.from} message={data.message} template={data.template}>
                <AudioPlayer source={data.audioUrl} />
              </GreetingCard>
              <MakeYourOwn />
            </div>
          </LanguageProvider>
        )}
      </div>
    </main>
  );
}
