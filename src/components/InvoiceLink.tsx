import type { Invoice } from '../domain/order'

interface Props {
  invoice: Invoice
  primary?: boolean
}

export function InvoiceLink({ invoice, primary = false }: Props) {
  return (
    <a
      className={primary ? 'button button--primary' : 'button'}
      href={invoice.url}
      download={`Счёт ${invoice.number}.pdf`}
    >
      Скачать счёт, PDF
    </a>
  )
}
