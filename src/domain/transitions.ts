import { totalKopecks, type Order, type OrderItem } from './order'

/** Отказ от предложенного товара. Причина необязательна, но помогает искать дальше. */
export interface ReturnRequest {
  itemId: number
  comment: string | null
}

export const withoutOffer = (
  { id, clientName, quantity, unit }: OrderItem,
  comment: string | null = null,
): OrderItem => ({ id, clientName, quantity, unit, status: 'pending', comment })

/**
 * Покупателю не подошла замена: позиции возвращаются в подбор, их цена уходит
 * из итога. Прежний счёт выставлен на другой состав, поэтому он больше не действует.
 */
export function returnToMatching(order: Order, requests: readonly ReturnRequest[]): Order {
  return {
    ...order,
    stage: 'matching',
    payment: 'notIssued',
    invoice: null,
    previousTotalKopecks: totalKopecks(order),
    items: order.items.map((item) => {
      const request = requests.find(({ itemId }) => itemId === item.id)
      return request ? withoutOffer(item, request.comment?.trim() || null) : item
    }),
  }
}
