import { formatEta, formatMoney, keepUnits, plural } from '../domain/format'
import { matchedItems, totalKopecks, type Order, type OrderItem } from '../domain/order'
import { describeTotal } from '../domain/status'
import type { ReturnRequest } from '../domain/transitions'
import { ReplacementButtons, type Replacement } from './ReplacementButtons'

interface Props {
  order: Order
  rejected: ReturnRequest[]
  replacement: Replacement
  /** Есть только на этапе подтверждения */
  onToggleRejected?: (id: number) => void
  onComment: (id: number, comment: string) => void
}

/*
 * На телефоне строки превращаются в карточки через CSS. Смена display сбрасывает
 * табличную семантику в части браузеров, поэтому роли указаны явно.
 */
export function ItemsTable({
  order,
  rejected,
  replacement,
  onToggleRejected,
  onComment,
}: Props) {
  const matched = matchedItems(order).length

  return (
    <section className="items" aria-labelledby="items-title">
      <div className="items__head">
        <h2 id="items-title">Товары в заявке</h2>
        <p>
          Подобрано {matched} из {order.items.length}
        </p>
      </div>

      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">
              №
            </th>
            <th role="columnheader" scope="col">
              Вы запросили
            </th>
            <th role="columnheader" scope="col">
              Мы предлагаем
            </th>
            <th role="columnheader" scope="col" className="number">
              Кол-во
            </th>
            <th role="columnheader" scope="col" className="number">
              Цена
            </th>
            <th role="columnheader" scope="col" className="number">
              Сумма
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {order.items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              hasTotal={matched > 0}
              rejection={rejected.find(({ itemId }) => itemId === item.id)}
              onToggleRejected={onToggleRejected}
              onComment={onComment}
            />
          ))}
        </tbody>
      </table>

      {replacement.count > 0 && (
        <div className="items__replacement">
          <ReplacementButtons {...replacement} />
        </div>
      )}

      {matched > 0 && (
        <p className="items__total">
          <span>
            {describeTotal(order).label}, {plural(matched, 'позиция', 'позиции', 'позиций')}
          </span>
          <strong>{formatMoney(totalKopecks(order))}</strong>
        </p>
      )}
    </section>
  )
}

interface ItemRowProps {
  item: OrderItem
  /** Пока не оценена ни одна позиция, пояснять «Не в итоге» нечего */
  hasTotal: boolean
  rejection: ReturnRequest | undefined
  onToggleRejected?: (id: number) => void
  onComment: (id: number, comment: string) => void
}

function ItemRow({ item, hasTotal, rejection, onToggleRejected, onComment }: ItemRowProps) {
  return (
    <tr role="row" className={`item item--${rejection ? 'rejected' : item.status}`}>
      <td role="cell" className="item__id">
        {item.id}
      </td>
      <td role="cell" className="item__requested" data-label="Вы запросили">
        {keepUnits(item.clientName)}
      </td>
      <td role="cell" className="item__offer" data-label="Мы предлагаем">
        <OfferCell item={item} />
        {item.status === 'matched' && onToggleRejected && (
          <button
            type="button"
            className="item__reject"
            onClick={() => onToggleRejected(item.id)}
          >
            {rejection ? 'Оставить этот товар' : 'Не подходит'}
            <span className="visually-hidden">: {item.offer.name}</span>
          </button>
        )}
        {rejection && (
          <label className="item__comment">
            Что не подошло? Можно не заполнять
            <textarea
              rows={2}
              maxLength={200}
              value={rejection.comment ?? ''}
              onChange={(event) => onComment(item.id, event.target.value)}
            />
          </label>
        )}
      </td>
      <td role="cell" className="item__quantity number" data-label="Кол-во">
        {item.quantity}&nbsp;{item.unit}
      </td>
      {item.status === 'matched' ? (
        <>
          <td role="cell" className="item__price number" data-label="Цена">
            <span className="item__money">{formatMoney(item.offer.unitPriceKopecks)}</span>
          </td>
          <td role="cell" className="item__sum number" data-label="Сумма">
            <span className="item__money">{formatMoney(item.offer.lineTotalKopecks)}</span>
          </td>
        </>
      ) : (
        <>
          <td role="cell" className="item__price number" data-label="Цена">
            {!hasTotal ? '—' : item.status === 'pending' ? 'Уточняем' : 'Нет'}
          </td>
          <td role="cell" className="item__sum number" data-label="Сумма">
            {hasTotal ? 'Не в итоге' : '—'}
          </td>
        </>
      )}
    </tr>
  )
}

function OfferCell({ item }: { item: OrderItem }) {
  switch (item.status) {
    case 'matched':
      return (
        <>
          <span className="item__name">{keepUnits(item.offer.name)}</span>
          <span className="item__meta">Артикул {item.offer.sku}</span>
          <span className="item__meta">
            Отгрузка:{' '}
            {item.offer.shippingEta ? formatEta(item.offer.shippingEta) : 'срок уточняем'}
          </span>
        </>
      )
    case 'pending':
      return (
        <>
          <span className="item__waiting">Ожидает подбора</span>
          {item.comment && <span className="item__meta">Ваш комментарий: {item.comment}</span>}
        </>
      )
    case 'unavailable':
      return (
        <>
          <span className="item__name">Не удалось подобрать</span>
          <span className="item__meta">В заказ и счёт не входит</span>
        </>
      )
  }
}
