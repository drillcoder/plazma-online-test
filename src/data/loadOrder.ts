import type { Order, OrderItem, Payment, Stage } from '../domain/order'
import raw from './order.json'

type RawItem = (typeof raw.items)[number]

function toItem(item: RawItem): OrderItem {
  const { id, clientName, quantity, unit } = item
  const requested = { id, clientName, quantity, unit }

  if (
    item.status !== 'matched' ||
    item.supplierName === null ||
    item.supplierSku === null ||
    item.unitPriceKopecks === null ||
    item.lineTotalKopecks === null
  ) {
    return { ...requested, status: 'pending', comment: null }
  }

  return {
    ...requested,
    status: 'matched',
    offer: {
      name: item.supplierName,
      sku: item.supplierSku,
      unitPriceKopecks: item.unitPriceKopecks,
      lineTotalKopecks: item.lineTotalKopecks,
      shippingEta: item.shippingEta,
    },
  }
}

function toStage(processed: number, total: number): Stage {
  if (processed === 0) return 'received'
  return processed < total ? 'matching' : 'approval'
}

const toPayment = (status: string): Payment => (status === 'paid' ? 'paid' : 'unpaid')

/** Единственное место, которое знает формат order.json. Здесь же был бы ответ API. */
export function loadOrder(): Order {
  const { name, inn, kpp, address, email } = raw.payer
  return {
    number: raw.number,
    stage: toStage(raw.processedCount, raw.totalCount),
    payment: toPayment(raw.paymentStatus),
    payer: { name, inn, kpp, address, email },
    invoice: {
      number: raw.invoice.number,
      // В JSON путь от корня домена, а сайт может лежать в подпапке, поэтому делаем его относительным.
      url: `.${raw.invoice.url}`,
    },
    previousTotalKopecks: null,
    items: raw.items.map(toItem),
  }
}
