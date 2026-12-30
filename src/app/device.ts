interface AudioSessionNavigator extends Navigator {
  audioSession?: { type: string }
}

export const isCompactScreen = (): boolean => window.matchMedia('(max-width: 700px), (max-height: 500px)').matches

export function preferSpeakerPlayback(): void {
  const { audioSession } = navigator as AudioSessionNavigator
  if (audioSession) audioSession.type = 'playback'
}

export async function keepScreenAwake(): Promise<void> {
  try {
    await navigator.wakeLock?.request('screen')
  } catch {
    return
  }
}
