import { TONES, type ToneId } from '../audio/presets'
import { SCALES, type ScaleId } from '../music/scale'
import { element } from './elements'

export interface ControlHandlers {
  onTone: (tone: ToneId) => void
  onScale: (scale: ScaleId) => void
  onUndo: () => void
  onClear: () => void
  onToggleHud: () => void
  onRecord: () => void
}

function fillSelect<K extends string>(
  id: string,
  options: Record<K, { label: string }>,
  selected: K,
  onChange: (value: K) => void,
): void {
  const select = element<HTMLSelectElement>(id)
  for (const [value, { label }] of Object.entries<{ label: string }>(options)) {
    select.add(new Option(label, value, value === selected, value === selected))
  }
  select.addEventListener('change', () => {
    onChange(select.value as K)
    select.blur()
  })
}

export function setupControls(handlers: ControlHandlers): void {
  fillSelect<ToneId>('tone', TONES, 'crunch', handlers.onTone)
  fillSelect<ScaleId>('scale', SCALES, 'pentatonic', handlers.onScale)

  element('undo').addEventListener('click', handlers.onUndo)
  element('clear').addEventListener('click', handlers.onClear)
  element('toggle-hud').addEventListener('click', handlers.onToggleHud)

  const shortcuts: Record<string, () => void> = {
    z: handlers.onUndo,
    c: handlers.onClear,
    h: handlers.onToggleHud,
    r: handlers.onRecord,
  }
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    shortcuts[event.key.toLowerCase()]?.()
  })
}
