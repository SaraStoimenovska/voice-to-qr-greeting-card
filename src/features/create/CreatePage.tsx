import { useState, type CSSProperties } from 'react';
import { DEFAULT_THEME, TEMPLATES, type TemplateName } from '../../shared/templates';
import { saveMessage } from '../../lib/message';
import { useRecorder } from './useRecorder';
import { AudioPlayer } from '../../shared/AudioPlayer';
import { QrCard } from './QrCard';
import { GreetingCard } from '../../shared/GreetingCard';
import { RecordingTimer } from './RecordingTimer';
import { Turnstile } from './Turnstile';
import { TEXT_LIMITS } from '../../config';

export function CreatePage() {
  const [to, setTo] = useState('');
  const [from, setFrom] = useState('');
  const [message, setMessage] = useState('');
  const [template, setTemplate] = useState<TemplateName | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [link, setLink] = useState('');
  const { isRecording, blob, error, start, stop, reset } = useRecorder();
  const theme = template ? TEMPLATES[template] : DEFAULT_THEME;
  const [token, setToken] = useState('');

  function record() {
    setLink('');
    setSaveError('');
    start();
  }

  async function handleCreate() {
    if (!blob) return;
    setSaving(true);
    setSaveError('');
    try {
      const id = await saveMessage({ blob, to, from, message, template, token });
      setLink(`${location.origin}${location.pathname}?id=${id}`);
    } catch (err) {
      console.error(err);
      setSaveError(err instanceof Error ? err.message : 'Could not save the message.');
    } finally {
      setSaving(false);
      setToken('');
    }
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

  return (
    <main className="page" style={{ background: theme.page, color: theme.onPage, '--accent': theme.accent } as CSSProperties}>
      <div className="container">
        <h1>Record a message</h1>
        <button className={isRecording ? 'record recording' : 'record'} onClick={isRecording ? stop : record} disabled={saving}>
          {isRecording ? 'Stop' : blob ? 'Record again' : 'Record'}
        </button>

        {isRecording && <RecordingTimer />}

        {error && <p role="alert">{error}</p>}

        <>
          <input value={to} onChange={e => setTo(e.target.value)} maxLength={TEXT_LIMITS.name} placeholder="To (optional)" />
          <input value={from} onChange={e => setFrom(e.target.value)} maxLength={TEXT_LIMITS.name} placeholder="From (optional)" />
          <textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={TEXT_LIMITS.message} placeholder="Message (optional)" />
          <select aria-label="Card template" value={template ?? ''} onChange={e => setTemplate((e.target.value || undefined) as TemplateName | undefined)}>
            <option value="">No template</option>
            {Object.entries(TEMPLATES).map(([key, t]) => <option key={key} value={key}>{t.label}</option>)}
          </select>

          <GreetingCard to={to} from={from} message={message} template={template}>
            {blob && <AudioPlayer source={blob} />}
          </GreetingCard>

          {blob && !link && !saving && <Turnstile onToken={setToken} />}
          {blob && !link && (
            <button onClick={handleCreate} disabled={saving || !token}>
              {saving ? 'Saving…' : 'Create QR code'}
            </button>
          )}

          {saveError && <p role="alert">{saveError}</p>}
          {link && <QrCard link={link} />}
        </>

        {!isRecording && (
          <button className="secondary" onClick={handleReset} disabled={saving}>Reset</button>
        )}
      </div>
    </main>
  );
}
