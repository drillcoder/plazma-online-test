/** Этап обработки заявки. Оплата сюда намеренно не входит: это отдельная ось. */
export const STAGES = ['received', 'matching', 'approval', 'preparing', 'shipped'] as const
export type Stage = (typeof STAGES)[number]

export type Payment = 'notIssued' | 'unpaid' | 'paid'

export interface Offer {
  name: string
  sku: string
  unitPriceKopecks: number
  lineTotalKopecks: number
  /** null, если поставщик не назвал срок */
  shippingEta: string | null
}

interface RequestedItem {
  id: number
  clientName: string
  quantity: number
  unit: string
}

/** Цена есть только у подобранной позиции, поэтому «0 ₽» для остальных невозможен по типам. */
export type OrderItem = RequestedItem &
  (
    | { status: 'matched'; offer: Offer }
    /** comment — что просил учесть покупатель, когда отказался от прежней замены */
    | { status: 'pending'; comment: string | null }
    | { status: 'unavailable' }
  )

export type MatchedItem = Extract<OrderItem, { status: 'matched' }>

export interface Payer {
  name: string
  inn: string
  kpp: string
  address: string
  email: string
}

export interface Invoice {
  number: string
  url: string
}

export interface Order {
  number: string
  stage: Stage
  payment: Payment
  payer: Payer
  /** null, если счёта ещё нет или прежний устарел из-за смены состава */
  invoice: Invoice | null
  /** Итог до последнего изменения состава, null — состав не менялся */
  previousTotalKopecks: number | null
  items: OrderItem[]
}

export const isMatched = (item: OrderItem): item is MatchedItem => item.status === 'matched'

export const matchedItems = (order: Order) => order.items.filter(isMatched)

/** Позиции, которые ещё ищем. */
export const pendingItems = (order: Order) => order.items.filter((item) => item.status === 'pending')

/** Позиции, которые найти не удалось. */
export const unavailableItems = (order: Order) =>
  order.items.filter((item) => item.status === 'unavailable')

export const totalKopecks = (order: Order) =>
  matchedItems(order).reduce((sum, item) => sum + item.offer.lineTotalKopecks, 0)
