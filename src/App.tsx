import { useRef, useState } from 'react'
import { DemoBar } from './components/DemoBar'
import { ItemsTable } from './components/ItemsTable'
import { PayerDetails } from './components/PayerDetails'
import { StatusPanel } from './components/StatusPanel'
import { Summary } from './components/Summary'
import { buildOrder, viewToSearch, type ScenarioId, type View } from './data/scenarios'
import type { ReturnRequest } from './domain/transitions'

export function App({ initialView }: { initialView: View }) {
  const [view, setView] = useState(initialView)
  /** Товары, которые покупатель отметил как неподходящие, но ещё не отправил на замену */
  const [rejected, setRejected] = useState<ReturnRequest[]>([])
  const statusRef = useRef<HTMLHeadingElement>(null)
  const order = buildOrder(view)

  const show = (next: View) => {
    // Состояние хранится в адресе, чтобы на любое из них можно было дать прямую ссылку.
    window.history.replaceState(null, '', viewToSearch(next))
    setView(next)
    setRejected([])
  }

  // Нажатая кнопка исчезает вместе с этапом, поэтому переводим фокус на новый статус.
  const answer = (next: View) => {
    show(next)
    statusRef.current?.focus()
    statusRef.current?.scrollIntoView({ block: 'center' })
  }

  const open = (scenario: ScenarioId) => show({ scenario, returned: [] })

  const toggleRejected = (id: number) =>
    setRejected((requests) =>
      requests.some(({ itemId }) => itemId === id)
        ? requests.filter(({ itemId }) => itemId !== id)
        : [...requests, { itemId: id, comment: null }],
    )

  const commentRejected = (id: number, comment: string) =>
    setRejected((requests) =>
      requests.map((request) => (request.itemId === id ? { ...request, comment } : request)),
    )

  const replacement = {
    count: rejected.length,
    onSubmit: () => answer({ scenario: view.scenario, returned: rejected }),
    onReset: () => setRejected([]),
  }

  return (
    <>
      <DemoBar view={view} onSelect={open} />
      <main>
        <StatusPanel
          order={order}
          headingRef={statusRef}
          replacement={replacement}
          onConfirm={() =>
            answer({
              scenario: order.invoice ? 'awaiting-payment' : 'awaiting-invoice',
              returned: [],
            })
          }
          onKeepSearching={() => answer({ scenario: 'matching', returned: [] })}
        />
        <div className="content">
          <Summary order={order} />
          <ItemsTable
            order={order}
            rejected={rejected}
            replacement={replacement}
            onToggleRejected={order.stage === 'approval' ? toggleRejected : undefined}
            onComment={commentRejected}
          />
          <PayerDetails payer={order.payer} />
        </div>
      </main>
    </>
  )
}
