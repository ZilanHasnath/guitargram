import { clock } from '../recording/formats'
import { element } from './elements'

export class RecordButton {
  private readonly button = element<HTMLButtonElement>('record')
  private text = ''

  onClick(handler: () => void): void {
    this.button.addEventListener('click', () => {
      this.button.blur()
      handler()
    })
  }

  show(recording: boolean, elapsed = 0): void {
    const text = recording ? `■ Stop ${clock(elapsed)}` : '● Record'
    if (text === this.text) return

    this.text = text
    this.button.textContent = text
    this.button.classList.toggle('recording', recording)
  }
}
