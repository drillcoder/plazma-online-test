import { isMatched, totalKopecks, type Offer, type Order } from '../domain/order'
import { returnToMatching, withoutOffer, type ReturnRequest } from '../domain/transitions'
import { loadOrder } from './loadOrder'

export const SCENARIO_IDS = [
  'received',
  'matching',
  'approval',
  'awaiting-payment',
  'paid',
  'shipped',
  'total-changed',
  'awaiting-invoice',
] as const
export type ScenarioId = (typeof SCENARIO_IDS)[number]

export const SCENARIO_GROUPS: { label: string; ids: ScenarioId[] }[] = [
  {
    label: 'Десятую позицию не нашли',
    ids: ['received', 'matching', 'approval', 'awaiting-payment', 'paid', 'shipped'],
  },
  { label: 'Десятую позицию нашли', ids: ['total-changed', 'awaiting-invoice'] },
]

export const SCENARIO_LABELS: Record<ScenarioId, string> = {
  received: 'Заявка получена',
  matching: 'Идёт подбор, 9 из 10',
  approval: 'Нужно решение покупателя',
  'awaiting-payment': 'Подтверждена, не оплачена',
  paid: 'Оплачена, готовится к отгрузке',
  shipped: 'Отгружена',
  'total-changed': 'Всё подобрано, итог изменился',
  'awaiting-invoice': 'Подтверждена, готовим счёт',
}

/** Состояние ровно из учебных данных. */
export const DEFAULT_SCENARIO: ScenarioId = 'matching'

/** Условное предложение: в order.json у десятой позиции нет ни товара, ни цены. */
const DEMO_UNIT_PRICE_KOPECKS = 124000
const demoOffer = (quantity: number): Offer => ({
  name: 'Тройник ПВХ для наружной канализации DN160/110, 45°',
  sku: 'DEMO-010',
  unitPriceKopecks: DEMO_UNIT_PRICE_KOPECKS,
  lineTotalKopecks: DEMO_UNIT_PRICE_KOPECKS * quantity,
  shippingEta: '5-7 рабочих дней после оплаты',
})

/** Пояснения для того, кто смотрит демо. Покупатель в настоящем кабинете их не увидит. */
export const SCENARIO_NOTES: Partial<Record<ScenarioId, string>> = {
  shipped: 'Заявка завершена. Дальше другой вариант: десятую позицию нашли.',
  'total-changed': 'Товар и цена десятой позиции условные: в исходных данных их нет.',
  'awaiting-invoice':
    'Конец демо: счёта на 10 позиций в учебных материалах нет. Товар и цена десятой позиции условные.',
}

/** Десятую позицию найти не удалось: итог и PDF-счёт из учебных данных остаются верными. */
function withLastUnavailable(order: Order): Order {
  return {
    ...order,
    items: order.items.map((item) =>
      item.status === 'pending' ? { ...item, status: 'unavailable' } : item,
    ),
  }
}

/** Десятая позиция найдена: итог вырос, прежний счёт на 9 позиций устарел. */
function withLastMatched(order: Order): Order {
  return {
    ...order,
    payment: 'notIssued',
    invoice: null,
    previousTotalKopecks: totalKopecks(order),
    items: order.items.map((item) =>
      isMatched(item) ? item : { ...item, status: 'matched', offer: demoOffer(item.quantity) },
    ),
  }
}

export function buildScenario(id: ScenarioId): Order {
  const order = loadOrder()

  switch (id) {
    case 'received':
      return {
        ...order,
        stage: 'received',
        payment: 'notIssued',
        invoice: null,
        items: order.items.map((item) => withoutOffer(item)),
      }
    case 'matching':
      return order
    case 'approval':
      return { ...withLastUnavailable(order), stage: 'approval' }
    case 'awaiting-payment':
      return { ...withLastUnavailable(order), stage: 'preparing' }
    case 'paid':
      return { ...withLastUnavailable(order), stage: 'preparing', payment: 'paid' }
    case 'shipped':
      return { ...withLastUnavailable(order), stage: 'shipped', payment: 'paid' }
    case 'total-changed':
      return { ...withLastMatched(order), stage: 'approval' }
    case 'awaiting-invoice':
      return { ...withLastMatched(order), stage: 'preparing' }
  }
}

/** Что показано на странице: этап и позиции, которые покупатель вернул в подбор. */
export interface View {
  scenario: ScenarioId
  returned: ReturnRequest[]
}

export const DEFAULT_VIEW: View = { scenario: DEFAULT_SCENARIO, returned: [] }

export function buildOrder({ scenario, returned }: View): Order {
  const order = buildScenario(scenario)
  return returned.length > 0 ? returnToMatching(order, returned) : order
}

const isScenarioId = (value: string | null): value is ScenarioId =>
  SCENARIO_IDS.some((id) => id === value)

/** Адрес приходит извне, поэтому всё незнакомое молча отбрасываем. */
export function parseView(search: string): View {
  const params = new URLSearchParams(search)
  const state = params.get('state')
  const scenario = isScenarioId(state) ? state : DEFAULT_SCENARIO
  const order = buildScenario(scenario)
  if (order.stage !== 'approval') return { scenario, returned: [] }

  const requested = (params.get('returned') ?? '').split(',').map(Number)
  const returned = order.items
    .filter((item) => isMatched(item) && requested.includes(item.id))
    .map((item) => ({ itemId: item.id, comment: null }))
  return { scenario, returned }
}

/** Комментарии в адрес не попадают: это свободный текст покупателя, ссылками могут делиться. */
export function viewToSearch({ scenario, returned }: View): string {
  const suffix = returned.length > 0 ? `&returned=${returned.map(({ itemId }) => itemId).join(',')}` : ''
  return `?state=${scenario}${suffix}`
}
