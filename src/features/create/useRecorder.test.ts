// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRecorder } from './useRecorder';

class FakeRecorder {
  static isTypeSupported = () => true;
  state = 'inactive';
  mimeType = 'audio/mp4';
  stream: unknown;
  ondataavailable = () => {};
  onstop = () => {};
  constructor(stream: unknown) { this.stream = stream; }
  start() { this.state = 'recording'; }
  stop() { this.state = 'inactive'; this.onstop(); }
}

function fakeMicrophone(getUserMedia = vi.fn().mockResolvedValue({ getTracks: () => [] })) {
  vi.stubGlobal('MediaRecorder', FakeRecorder);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  return getUserMedia;
}

describe('useRecorder', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('ignores a second click while the microphone is opening', async () => {
    const getUserMedia = fakeMicrophone();
    const { result, unmount } = renderHook(() => useRecorder());
    await act(async () => { await Promise.all([result.current.start(), result.current.start()]); });
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    act(() => result.current.stop());
    expect(result.current.blob?.type).toBe('audio/mp4');
    unmount();
  });

  it('reports a blocked microphone', async () => {
    fakeMicrophone(vi.fn().mockRejectedValue(new Error('denied')));
    const { result } = renderHook(() => useRecorder());
    await act(() => result.current.start());
    expect(result.current.error).toContain('Allow microphone');
  });
});
