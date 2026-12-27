import { useState, type CSSProperties } from 'react';
import { GreetingCard } from '../../shared/GreetingCard';
import { AudioPlayer } from '../../shared/AudioPlayer';
import { DEFAULT_THEME, TEMPLATES, type TemplateName } from '../../shared/templates';
import { saveMessage } from '../../lib/message';
import { TEXT_LIMITS } from '../../config';
import { useText, type Language } from '../../i18n/context';
import type { TextKey } from '../../i18n/en';
import { useRecorder } from './useRecorder';
import { RecordingTimer } from './RecordingTimer';
import { Turnstile } from './Turnstile';
import { QrCard } from './QrCard';

export function CreatePage() {
  const { t, language, setLanguage } = useText();
  const [to, setTo] = useState('');
  const [from, setFrom] = useState('');
  const [message, setMessage] = useState('');
  const [template, setTemplate] = useState<TemplateName | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<TextKey | ''>('');
  const [link, setLink] = useState('');
  const [token, setToken] = useState('');
  const { isRecording, blob, error, start, stop, reset } = useRecorder();
  const theme = template ? TEMPLATES[template] : DEFAULT_THEME;
  const hasContent = Boolean(to.trim() || from.trim() || message.trim() || template || blob);

  function record() {
    setLink('');
    setSaveError('');
    start();
  }

  function handleReset() {
    reset();
    setTo('');
    setFrom('');
    setMessage('');
    setTemplate(undefined);
    setLink('');
    setSaveError('');
  }

  async function handleCreate() {
    if (!blob) return;
    setSaving(true);
    setSaveError('');
    try {
      const id = await saveMessage({ blob, to, from, message, template, token, language });
      setLink(`${location.origin}${location.pathname}?id=${id}`);
    } catch (err) {
      console.error(err);
      setSaveError(err instanceof Error ? (err.message as TextKey) : 'something_went_wrong');
    } finally {
      setSaving(false);
      setToken('');
    }
  }

  return (
    <main className="page" style={{ background: theme.page, color: theme.onPage, '--accent': theme.accent } as CSSProperties}>
      <div className="container">
        <div className="languages">
          {(['mk', 'en'] as Language[]).map(code => (
            // the language is saved with the message, so it locks once the QR exists
            <button key={code} type="button" aria-pressed={language === code} disabled={saving || !!link} onClick={() => setLanguage(code)}>
              {code.toUpperCase()}
            </button>
          ))}
        </div>

        <h1>{t.title}</h1>

        <button className={isRecording ? 'record recording' : 'record'} onClick={isRecording ? stop : record} disabled={saving}>
          {isRecording ? t.stop : blob ? t.record_again : t.record}
        </button>

        {isRecording && <RecordingTimer />}

        {error && <p role="alert">{t[error]}</p>}

        {!link && (
          <>
            <input value={to} onChange={e => setTo(e.target.value)} maxLength={TEXT_LIMITS.name} placeholder={t.to_placeholder} />

            <input value={from} onChange={e => setFrom(e.target.value)} maxLength={TEXT_LIMITS.name} placeholder={t.from_placeholder} />

            <textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={TEXT_LIMITS.message} placeholder={t.message_placeholder} />

            <select aria-label={t.template} value={template ?? ''} onChange={e => setTemplate((e.target.value || undefined) as TemplateName | undefined)}>
              <option value="">{t.no_template}</option>
              {(Object.keys(TEMPLATES) as TemplateName[]).map(name => <option key={name} value={name}>{t.templates[name].label}</option>)}
            </select>

            {hasContent && (
              <>
                <h2 className="preview-label">{t.preview}</h2>

                <GreetingCard to={to} from={from} message={message} template={template}>
                  {blob && <AudioPlayer source={blob} />}
                </GreetingCard>
              </>
            )}

            {blob && !saving && <Turnstile onToken={setToken} />}

            {blob && <button onClick={handleCreate} disabled={saving || !token}>{saving ? t.saving : t.create_qr}</button>}

            {saveError && <p role="alert">{t[saveError]}</p>}
          </>
        )}

        {link && <QrCard link={link} />}

        <button className="secondary" onClick={handleReset} disabled={saving || isRecording}>{t.reset}</button>      </div>
    </main>
  );
}
