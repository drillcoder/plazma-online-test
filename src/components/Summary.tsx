import { formatChange, formatMoney } from '../domain/format'
import { matchedItems, totalKopecks, type Order } from '../domain/order'
import { describePayment, describeTotal } from '../domain/status'
import { InvoiceLink } from './InvoiceLink'

export function Summary({ order }: { order: Order }) {
  const total = describeTotal(order)
  const payment = describePayment(order)
  const previous = order.previousTotalKopecks
  const hasPrices = matchedItems(order).length > 0

  return (
    <section className="summary" aria-label="Сумма и счёт">
      <div className="summary__part">
        <h2 className="summary__label">{total.label}</h2>
        <p className={hasPrices ? 'summary__total' : 'summary__total summary__total--empty'}>
          {hasPrices ? formatMoney(totalKopecks(order)) : 'Пока не известна'}
        </p>
        {previous !== null && (
          <dl className="summary__change">
            <div>
              <dt>Было</dt>
              <dd>{formatMoney(previous)}</dd>
            </div>
            <div>
              <dt>Изменение</dt>
              <dd>{formatChange(totalKopecks(order) - previous)}</dd>
            </div>
          </dl>
        )}
        <p className="summary__note">{total.note}</p>
      </div>

      <div className="summary__part">
        <div className="summary__payment">
          <h2 className="summary__label">
            {order.invoice ? `Счёт ${order.invoice.number}` : 'Счёт и оплата'}
          </h2>
          <span className={`payment payment--${order.payment}`}>{payment.label}</span>
        </div>
        <p className="summary__note">{payment.note}</p>
        {order.invoice && (
          <>
            <InvoiceLink invoice={order.invoice} />
            <p className="summary__note">Счёт учебный, переводить по нему деньги нельзя.</p>
          </>
        )}
      </div>
    </section>
  )
}
