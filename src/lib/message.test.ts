import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveMessage } from './message';

const invoke = vi.hoisted(() => vi.fn());
vi.mock('./supabase', () => ({ supabase: { functions: { invoke } } }));

const input = { blob: new Blob(['a'], { type: 'audio/mp4' }), to: 'Alex', from: '', message: '', token: 't', language: 'en' as const };

describe('saveMessage', () => {
  beforeEach(() => invoke.mockReset());

  it('returns the new id', async () => {
    invoke.mockResolvedValue({ data: { id: '123' }, error: null });
    await expect(saveMessage(input)).resolves.toBe('123');
    expect(invoke.mock.calls[0][1].body.get('to')).toBe('Alex');
  });

  it('explains a failed verification', async () => {
    const context = Response.json({ error: 'Verification failed' }, { status: 403 });
    invoke.mockResolvedValue({ data: null, error: { context } });
    await expect(saveMessage(input)).rejects.toThrow('verification_failed');
  });

  it('explains a network failure', async () => {
    invoke.mockResolvedValue({ data: null, error: {} });
    await expect(saveMessage(input)).rejects.toThrow('couldnt_reach_server');
  });
});
