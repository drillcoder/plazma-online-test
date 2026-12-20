import {
  SCENARIO_GROUPS,
  SCENARIO_IDS,
  SCENARIO_LABELS,
  SCENARIO_NOTES,
  type ScenarioId,
  type View,
} from '../data/scenarios'

interface Props {
  view: View
  onSelect: (id: ScenarioId) => void
}

/** Временный пункт: такое состояние получается только из действий покупателя. */
const RETURNED = 'returned'

export function DemoBar({ view, onSelect }: Props) {
  const index = SCENARIO_IDS.indexOf(view.scenario)
  const previous = SCENARIO_IDS[index - 1]
  const isLast = index === SCENARIO_IDS.length - 1
  const next = isLast ? SCENARIO_IDS[0] : SCENARIO_IDS[index + 1]
  const note = SCENARIO_NOTES[view.scenario]
  const isReturned = view.returned.length > 0

  return (
    <aside className="demo" aria-label="Управление демонстрацией">
      <div className="demo__inner">
        <label className="demo__label" htmlFor="scenario">
          Демо: этап заявки
        </label>
        <div className="demo__controls">
          <button
            type="button"
            aria-label="Предыдущий этап"
            disabled={!previous}
            onClick={() => previous && onSelect(previous)}
          >
            ←
          </button>
          <select
            id="scenario"
            value={isReturned ? RETURNED : view.scenario}
            onChange={(event) => onSelect(event.target.value as ScenarioId)}
          >
            {isReturned && (
              <option value={RETURNED} disabled>
                Покупатель попросил замену
              </option>
            )}
            {SCENARIO_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.ids.map((id) => (
                  <option key={id} value={id}>
                    {SCENARIO_IDS.indexOf(id) + 1}. {SCENARIO_LABELS[id]}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <button
            type="button"
            aria-label={isLast ? 'Начать сначала' : 'Следующий этап'}
            title={isLast ? 'Начать сначала' : undefined}
            onClick={() => onSelect(next)}
          >
            {isLast ? '↺' : '→'}
          </button>
        </div>
        {note && <p className="demo__note">{note}</p>}
      </div>
    </aside>
  )
}
