import { formatMoney, plural } from './format'
import {
  isMatched,
  matchedItems,
  pendingItems,
  totalKopecks,
  unavailableItems,
  type Order,
  type OrderItem,
  type Stage,
} from './order'

export const STAGE_LABELS: Record<Stage, string> = {
  received: 'Заявка получена',
  matching: 'Подбор товаров',
  approval: 'Ваше подтверждение',
  preparing: 'Подготовка к отгрузке',
  shipped: 'Отгрузка',
}

export type BuyerAction = 'none' | 'confirm' | 'pay'

export const ACTION_LABELS: Record<BuyerAction, string> = {
  none: 'От вас ничего не требуется',
  confirm: 'Нужно ваше решение',
  pay: 'Нужно оплатить счёт',
}

export interface StatusText {
  title: string
  text: string
  next: string | null
  action: BuyerAction
}

const positions = (count: number) => plural(count, 'позиция', 'позиции', 'позиций')

const names = (items: OrderItem[]) => items.map((item) => item.clientName).join('; ')

/** Что сейчас происходит, что будет дальше и нужен ли покупатель. */
export function describeStatus(order: Order): StatusText {
  switch (order.stage) {
    case 'received':
      return {
        title: 'Мы получили вашу заявку',
        text: `В заявке ${positions(order.items.length)}. Скоро начнём искать товары у поставщиков.`,
        next: 'Подберём товары, и здесь появятся цены и сроки отгрузки.',
        action: 'none',
      }
    case 'matching':
      return describeMatching(order)
    case 'approval':
      return describeApproval(order)
    case 'preparing':
      return describePreparing(order)
    case 'shipped':
      return {
        title: 'Заказ отгружен',
        text: `Отгружено: ${positions(matchedItems(order).length)}. Счёт оплачен полностью.`,
        next: null,
        action: 'none',
      }
  }
}

function describeMatching(order: Order): StatusText {
  const unavailable = unavailableItems(order)
  const rest =
    unavailable.length > 0
      ? `Найти не удалось: ${names(unavailable)}.`
      : 'По остальным позициям цены и сроки уже известны.'

  return {
    title: `Подобрано ${matchedItems(order).length} из ${positions(order.items.length)}`,
    text: `Ещё ищем: ${names(pendingItems(order))}. ${rest}`,
    next: 'Закончим подбор и попросим вас подтвердить состав заказа.',
    action: 'none',
  }
}

function describeApproval(order: Order): StatusText {
  const unavailable = unavailableItems(order)
  const matched = matchedItems(order).length
  const hint = 'Если какой-то товар не подходит, отметьте это в его строке.'
  const common = { next: 'После подтверждения счёт можно будет оплатить.', action: 'confirm' } as const

  if (order.previousTotalKopecks !== null) {
    return {
      ...common,
      title: 'Всё подобрано, итог изменился',
      text: `Теперь в заказе ${positions(matched)}. Итог был ${formatMoney(order.previousTotalKopecks)}, стал ${formatMoney(totalKopecks(order))}. ${hint}`,
      next: 'После подтверждения выставим новый счёт.',
    }
  }

  return {
    ...common,
    title: 'Проверьте и подтвердите заказ',
    text:
      unavailable.length > 0
        ? `Не удалось подобрать: ${names(unavailable)}. Можно заказать остальные ${positions(matched)} или попросить нас поискать ещё. ${hint}`
        : `Все позиции подобраны. ${hint}`,
  }
}

function describePreparing(order: Order): StatusText {
  const total = formatMoney(totalKopecks(order))

  if (order.payment === 'paid') {
    return {
      title: 'Готовим товары к отгрузке',
      text: 'Оплата получена. Срок отгрузки указан у каждой позиции и считается со дня оплаты.',
      next: 'Отгрузим товары и обновим статус на этой странице.',
      action: 'none',
    }
  }
  if (!order.invoice) {
    return {
      title: 'Заказ подтверждён, готовим счёт',
      text: `Новый счёт будет на ${total}. Если вы скачали прежний, не оплачивайте его.`,
      next: 'Выставим счёт, и его можно будет скачать и оплатить.',
      action: 'none',
    }
  }
  return {
    title: 'Заказ подтверждён, ждём оплату',
    text: `Оплатите счёт на ${total}. Сроки отгрузки считаются со дня оплаты.`,
    next: 'Получим оплату и начнём готовить товары к отгрузке.',
    action: 'pay',
  }
}

export interface TotalText {
  label: string
  note: string
}

export function describeTotal(order: Order): TotalText {
  const matched = matchedItems(order).length
  const excluded = order.items.filter((item) => !isMatched(item))

  if (matched === 0) {
    return { label: 'Сумма заказа', note: 'Посчитаем, когда подберём товары и узнаем цены.' }
  }
  if (order.stage === 'matching') {
    return {
      label: 'Предварительный итог',
      note: `Это сумма ${matched} из ${positions(order.items.length)}. Сюда не входит: ${names(excluded)}. Когда подберём товар, итог изменится.`,
    }
  }
  const exclusion = excluded.length > 0 ? ` Не входит: ${names(excluded)}.` : ''
  return { label: 'Итог заказа', note: `${positions(matched)}.${exclusion}` }
}

export interface PaymentText {
  label: string
  note: string
}

export function describePayment(order: Order): PaymentText {
  const { invoice, payment, stage } = order

  if (!invoice) {
    if (order.previousTotalKopecks === null) {
      return {
        label: 'Счёт ещё не выставлен',
        note: 'Счёт можно будет скачать здесь после подбора товаров.',
      }
    }
    return {
      label: 'Нужен новый счёт',
      note:
        stage === 'preparing'
          ? 'Состав заказа изменился, прежний счёт не действует. Новый появится здесь.'
          : 'Состав заказа изменился, прежний счёт не действует. Новый выставим после подтверждения.',
    }
  }
  if (payment === 'paid') return { label: 'Оплачен', note: 'Оплата получена полностью.' }

  const label = 'Не оплачен'
  if (stage === 'matching') {
    const count = positions(matchedItems(order).length)
    return { label, note: `В счёте ${count}. Пока не оплачивайте его: сумма может измениться.` }
  }
  if (stage === 'approval') {
    return { label, note: 'Оплачивайте после того, как подтвердите заказ.' }
  }
  return { label, note: 'Заказ подтверждён, счёт можно оплатить.' }
}
