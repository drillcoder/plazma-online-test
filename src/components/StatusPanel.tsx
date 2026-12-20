import type { Ref } from 'react'
import { plural } from '../domain/format'
import { matchedItems, unavailableItems, type Order } from '../domain/order'
import { ACTION_LABELS, describeStatus } from '../domain/status'
import { InvoiceLink } from './InvoiceLink'
import { ReplacementButtons, type Replacement } from './ReplacementButtons'
import { StageTracker } from './StageTracker'

interface Props {
  order: Order
  headingRef: Ref<HTMLHeadingElement>
  replacement: Replacement
  onConfirm: () => void
  onKeepSearching: () => void
}

export function StatusPanel({
  order,
  headingRef,
  replacement,
  onConfirm,
  onKeepSearching,
}: Props) {
  const { title, text, next, action } = describeStatus(order)
  const matched = matchedItems(order).length

  return (
    <header className="status">
      <div className="status__inner">
        <h1 className="status__number">Заявка № {order.number}</h1>

        <div aria-live="polite">
          <h2 className="status__title" ref={headingRef} tabIndex={-1}>
            {title}
          </h2>
          <p className={action === 'none' ? 'badge' : 'badge badge--action'}>
            {ACTION_LABELS[action]}
          </p>
          <p className="status__text">{text}</p>
        </div>

        {action === 'confirm' && replacement.count > 0 && (
          <div className="status__buttons">
            <ReplacementButtons {...replacement} />
          </div>
        )}
        {action === 'confirm' && replacement.count === 0 && (
          <div className="status__buttons">
            <button type="button" className="button button--primary" onClick={onConfirm}>
              Подтвердить {plural(matched, 'позицию', 'позиции', 'позиций')}
            </button>
            {unavailableItems(order).length > 0 && (
              <button type="button" className="button" onClick={onKeepSearching}>
                Попросить поискать ещё
              </button>
            )}
          </div>
        )}
        {action === 'pay' && order.invoice && (
          <div className="status__buttons">
            <InvoiceLink invoice={order.invoice} primary />
          </div>
        )}

        <StageTracker stage={order.stage} />

        {next && (
          <p className="status__next">
            <strong>Что дальше.</strong> {next}
          </p>
        )}
      </div>
    </header>
  )
}
