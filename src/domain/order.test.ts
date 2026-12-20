import { describe, expect, it } from 'vitest'
import csv from '../data/positions.csv?raw'
import raw from '../data/order.json'
import { loadOrder } from '../data/loadOrder'
import { buildScenario, parseView, SCENARIO_IDS, viewToSearch } from '../data/scenarios'
import { formatChange, formatEta, formatMoney, keepUnits, plural } from './format'
import { matchedItems, pendingItems, totalKopecks } from './order'
import { describeStatus, describeTotal } from './status'
import { returnToMatching } from './transitions'

describe('учебные данные', () => {
  it('итог по подобранным позициям равен 131 786 ₽', () => {
    const order = loadOrder()
    expect(totalKopecks(order)).toBe(13178600)
    expect(totalKopecks(order)).toBe(raw.totalKopecks)
    expect(formatMoney(totalKopecks(order))).toBe('131\u00a0786\u00a0₽')
  })

  it('сумма каждой строки равна цене, умноженной на количество', () => {
    for (const { quantity, offer } of matchedItems(loadOrder())) {
      expect(offer.lineTotalKopecks).toBe(offer.unitPriceKopecks * quantity)
    }
  })

  it('счётчики в JSON совпадают с позициями', () => {
    const order = loadOrder()
    expect(order.items).toHaveLength(raw.totalCount)
    expect(matchedItems(order)).toHaveLength(raw.processedCount)
  })

  it('путь к счёту относительный и работает в подпапке GitHub Pages', () => {
    expect(loadOrder().invoice?.url).toBe('./materials/invoice-demo.pdf')
  })

  it('JSON и CSV содержат одни и те же суммы', () => {
    const rows = csv.trim().split(/\r?\n/).slice(1)
    expect(rows).toHaveLength(raw.items.length)
    raw.items.forEach((item, index) => {
      expect(rows[index]).toContain(item.clientName)
      expect(rows[index]).toContain(
        `,${item.quantity},${item.unit},${item.unitPriceKopecks ?? ''},${item.lineTotalKopecks ?? ''},`,
      )
    })
  })
})

describe('состояния', () => {
  it('без десятой позиции итог на всех этапах совпадает со счётом', () => {
    for (const id of SCENARIO_IDS) {
      const order = buildScenario(id)
      if (!order.invoice) continue
      expect(totalKopecks(order)).toBe(raw.totalKopecks)
      expect(order.items.at(-1)).not.toHaveProperty('offer')
    }
  })

  it('до подбора нет ни цен, ни счёта', () => {
    const order = buildScenario('received')
    expect(pendingItems(order)).toHaveLength(10)
    expect(order.invoice).toBeNull()
  })

  it('действие требуется только при подтверждении и оплате', () => {
    const actions = SCENARIO_IDS.map((id) => [id, describeStatus(buildScenario(id)).action])
    expect(Object.fromEntries(actions)).toEqual({
      received: 'none',
      matching: 'none',
      approval: 'confirm',
      'awaiting-payment': 'pay',
      paid: 'none',
      shipped: 'none',
      'total-changed': 'confirm',
      'awaiting-invoice': 'none',
    })
  })

  it('итог назван предварительным, пока идёт подбор', () => {
    expect(describeTotal(buildScenario('matching')).label).toBe('Предварительный итог')
    expect(describeTotal(buildScenario('approval')).label).toBe('Итог заказа')
  })

  it('найденная десятая позиция увеличивает итог и отменяет прежний счёт', () => {
    const order = buildScenario('total-changed')
    const last = matchedItems(order).at(-1)!
    expect(matchedItems(order)).toHaveLength(10)
    expect(last.offer.lineTotalKopecks).toBe(last.offer.unitPriceKopecks * last.quantity)
    expect(order.previousTotalKopecks).toBe(raw.totalKopecks)
    expect(totalKopecks(order)).toBe(raw.totalKopecks + last.offer.lineTotalKopecks)
    expect(order.invoice).toBeNull()
  })
})

describe('возврат позиции в подбор', () => {
  const returned = returnToMatching(buildScenario('approval'), [
    { itemId: 8, comment: '  Нужен класс SN8 ' },
  ])

  it('убирает цену из итога и отменяет счёт', () => {
    expect(returned.stage).toBe('matching')
    expect(totalKopecks(returned)).toBe(13178600 - 4870000)
    expect(returned.previousTotalKopecks).toBe(13178600)
    expect(returned.invoice).toBeNull()
  })

  it('сохраняет комментарий покупателя, а пустой отбрасывает', () => {
    const find = (order: typeof returned) => order.items.find(({ id }) => id === 8)
    expect(find(returned)).toMatchObject({ status: 'pending', comment: 'Нужен класс SN8' })
    const empty = returnToMatching(buildScenario('approval'), [{ itemId: 8, comment: '  ' }])
    expect(find(empty)).toMatchObject({ comment: null })
  })

  it('отличает то, что ищем, от того, что не нашли', () => {
    const { text } = describeStatus(returned)
    expect(text).toContain('Ещё ищем: Труба DN160, 3 м.')
    expect(text).toContain('Найти не удалось: Тройник DN160/110 45°.')
  })
})

describe('адрес страницы', () => {
  it('сохраняет этап и возвращённые позиции', () => {
    const returned = [2, 8].map((itemId) => ({ itemId, comment: null }))
    expect(parseView(viewToSearch({ scenario: 'approval', returned }))).toEqual({
      scenario: 'approval',
      returned,
    })
  })

  it('не выносит комментарий покупателя в адрес', () => {
    const returned = [{ itemId: 8, comment: 'Нужен класс SN8' }]
    expect(viewToSearch({ scenario: 'approval', returned })).toBe('?state=approval&returned=8')
  })

  it('игнорирует незнакомые значения', () => {
    expect(parseView('?state=nope')).toEqual({ scenario: 'matching', returned: [] })
    expect(parseView('?state=approval&returned=10,99,abc')).toEqual({ scenario: 'approval', returned: [] })
    expect(parseView('?state=paid&returned=8')).toEqual({ scenario: 'paid', returned: [] })
  })
})

describe('форматирование', () => {
  it('показывает копейки, только если они есть', () => {
    expect(formatMoney(203850)).toBe('2\u00a0038,50\u00a0₽')
    expect(formatMoney(19000)).toBe('190\u00a0₽')
    expect(formatChange(-4870000)).toBe('−48\u00a0700\u00a0₽')
  })

  it('не отрывает единицу измерения от числа', () => {
    expect(keepUnits('Труба SN4, 3000 мм')).toBe('Труба SN4, 3000\u00a0мм')
    expect(keepUnits('Труба Ду110, 3 м')).toBe('Труба Ду110, 3\u00a0м')
    expect(keepUnits('DN110 муфта')).toBe('DN110 муфта')
  })

  it('склоняет слова и ставит тире в диапазоне', () => {
    expect(plural(1, 'позиция', 'позиции', 'позиций')).toBe('1\u00a0позиция')
    expect(plural(3, 'позиция', 'позиции', 'позиций')).toBe('3\u00a0позиции')
    expect(plural(11, 'позиция', 'позиции', 'позиций')).toBe('11\u00a0позиций')
    expect(formatEta('2-3 рабочих дня')).toBe('2–3 рабочих дня')
  })
})
