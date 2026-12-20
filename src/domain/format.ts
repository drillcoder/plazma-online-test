const NBSP = '\u00a0'

/** Деньги хранятся в копейках целым числом; копейки показываем, только если они есть. */
export function formatMoney(kopecks: number): string {
  const digits = kopecks % 100 === 0 ? 0 : 2
  const value = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(kopecks / 100)
  return `${value.replace(/\s/g, NBSP)}${NBSP}₽`
}

/** Изменение суммы со знаком: «+4 960 ₽», «−48 700 ₽» */
export const formatChange = (kopecks: number) =>
  `${kopecks < 0 ? '−' : '+'}${formatMoney(Math.abs(kopecks))}`

const pluralRules = new Intl.PluralRules('ru-RU')

/** plural(3, 'позиция', 'позиции', 'позиций') → «3 позиции» */
export function plural(count: number, one: string, few: string, many: string): string {
  const rule = pluralRules.select(count)
  const word = rule === 'one' ? one : rule === 'few' ? few : many
  return `${count}${NBSP}${word}`
}

/** Не даёт оторвать единицу от числа: «3000 мм», «3 м» */
export const keepUnits = (name: string) => name.replace(/(\d) (мм|м)(?![а-яё])/g, `$1${NBSP}$2`)

/** «2-3 рабочих дня» → «2–3 рабочих дня» */
export const formatEta = (eta: string) => eta.replace(/(\d)-(\d)/g, '$1–$2')
