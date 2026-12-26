import { useEffect, useRef, useState } from 'react'
import { History, dialogName } from './history'
import { Sidebar } from './sidebar'
import { Icon } from './icon'
import { useHistory } from './use-history'

function Failure({ retry }: { retry: () => void }) {
  return <div className="notice" role="alert">
    <Icon name="warning" size={28} />
    <p>Не удалось загрузить данные, попробуйте позже</p>
    <button className="btn" onClick={retry}>Повторить</button>
  </div>
}

export function App() {
  const { chatId, dialogs, history, select, refresh, retry, setPage } = useHistory()
  const drawer = useRef<HTMLDialogElement>(null)
  const [mobile, setMobile] = useState(() => window.matchMedia?.('(max-width: 760px)').matches ?? false)
  const contacts = dialogs.status === 'ready' ? dialogs.data : undefined
  const result = history.status === 'ready' ? history.data : undefined
  const current = contacts?.find(person => person.chat_id === chatId) ?? result?.messages[0]
  const title = chatId === null ? 'Все диалоги' : current ? dialogName(current) : String(chatId)

  function close() {
    if (drawer.current?.open) drawer.current.close()
  }

  useEffect(() => {
    const media = window.matchMedia?.('(max-width: 760px)')
    function resize(event: MediaQueryListEvent) {
      close()
      setMobile(event.matches)
    }
    media?.addEventListener('change', resize)
    window.addEventListener('popstate', close)
    return () => {
      media?.removeEventListener('change', resize)
      window.removeEventListener('popstate', close)
    }
  }, [])

  const refreshLabel = 'Обновить диалоги и сообщения'
  const refreshButton = (
    <button className="btn refresh" aria-label={refreshLabel} title={refreshLabel} onClick={refresh}>
      <Icon name="refresh" size={18} />
    </button>
  )
  const sidebar = (
    <div className="sidebar-content">
      <Sidebar dialogs={contacts} selected={chatId}
        headerAction={mobile
          ? <button className="btn mobile" aria-label="Закрыть список" onClick={close}><Icon name="close" /></button>
          : refreshButton}
        onSelect={id => { select(id); close() }} />
      {dialogs.status === 'loading' && <div className="notice" role="status">Загрузка диалогов…</div>}
      {dialogs.status === 'error' && <Failure retry={retry} />}
    </div>
  )
  return <div className="workspace">
    {mobile ? <dialog ref={drawer} aria-label="Список диалогов" className="sidebar"
      onClick={event => { if (event.target === event.currentTarget) close() }}>
      {sidebar}
    </dialog> : <aside className="sidebar">{sidebar}</aside>}
    <main>
      <header className="toolbar">
        <button className="btn mobile" aria-label="Диалоги" onClick={() => drawer.current?.showModal()}>
          <Icon name="menu" />
        </button>
        <div className="heading">
          <h1>{title}</h1>
          {result && <small>{chatId !== null && current?.username && current.display_name
            ? '@' + current.username + ' · ' : ''}Сообщений: {result.pagination.total_messages}</small>}
        </div>
        {mobile && refreshButton}
      </header>
      {history.status === 'loading' && <div className="notice" role="status">
        <span className="loading loading-spinner" />Загрузка сообщений…
      </div>}
      {history.status === 'error' && <Failure retry={retry} />}
      {result && <History key={chatId} data={result} all={chatId === null} onPage={setPage} />}
    </main>
  </div>
}
