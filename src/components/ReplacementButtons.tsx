import { plural } from '../domain/format'

export interface Replacement {
  count: number
  onSubmit: () => void
  onReset: () => void
}

export function ReplacementButtons({ count, onSubmit, onReset }: Replacement) {
  return (
    <>
      <button type="button" className="button button--primary" onClick={onSubmit}>
        Найти замену для {plural(count, 'позиции', 'позиций', 'позиций')}
      </button>
      <button type="button" className="button" onClick={onReset}>
        Снять отметки
      </button>
    </>
  )
}
