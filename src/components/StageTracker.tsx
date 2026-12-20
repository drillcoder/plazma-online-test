import { STAGES, type Stage } from '../domain/order'
import { STAGE_LABELS } from '../domain/status'

export function StageTracker({ stage }: { stage: Stage }) {
  const current = STAGES.indexOf(stage)
  // Отгрузка — последний этап: дойдя до него, заявка завершена.
  const finished = stage === 'shipped'

  return (
    <ol className="tracker" aria-label="Этапы обработки заявки">
      {STAGES.map((id, index) => {
        const state = index < current || finished ? 'done' : index === current ? 'current' : 'ahead'
        const caption = { done: 'Пройден', current: 'Сейчас', ahead: 'Впереди' }[state]
        return (
          <li
            key={id}
            className={`tracker__stage tracker__stage--${state}`}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className="tracker__label">{STAGE_LABELS[id]}</span>
            <span className="tracker__caption">{caption}</span>
          </li>
        )
      })}
    </ol>
  )
}
