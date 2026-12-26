import { useCallback, useEffect, useState } from 'react'
import { getDialogs, getMessages } from './api'

type Result<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T }

function useRequest<T>(load: (signal: AbortSignal) => Promise<T>, revision: number): Result<T> {
  const [result, setResult] = useState<{
    load: typeof load
    revision: number
    response: Result<T>
  }>()
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    function complete(response: Result<T>) {
      if (!signal.aborted) setResult({ load, revision, response })
    }
    load(signal).then(
      data => complete({ status: 'ready', data }),
      () => complete({ status: 'error' }),
    )
    return () => controller.abort()
  }, [load, revision])
  return result?.load === load && result.revision === revision ? result.response : { status: 'loading' }
}

function selectedId() {
  const ids = new URLSearchParams(location.search).getAll('chat_id')
  const raw = ids[0]
  return ids.length === 1 && raw && /^[1-9]\d*$/.test(raw) && Number.isSafeInteger(Number(raw))
    ? Number(raw) : null
}

function dialogUrl(id: number | null) {
  const url = new URL(location.href)
  url.search = id === null ? '' : '?chat_id=' + id
  return url
}

export function useHistory() {
  const [chatId, setChatId] = useState(selectedId)
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    function navigate() {
      const id = selectedId()
      const url = dialogUrl(id)
      if (url.href !== location.href) window.history.replaceState(window.history.state, '', url)
      setChatId(id)
      setPage(1)
    }
    navigate()
    window.addEventListener('popstate', navigate)
    return () => window.removeEventListener('popstate', navigate)
  }, [])

  function select(id: number | null) {
    const url = dialogUrl(id)
    if (url.href !== location.href) window.history.pushState(null, '', url)
    setChatId(id)
    setPage(1)
  }

  function refresh() {
    setPage(1)
    setRevision(value => value + 1)
  }

  const dialogs = useRequest(getDialogs, revision)
  const history = useRequest(useCallback(async (signal: AbortSignal) => {
    const result = await getMessages(chatId, page, signal)
    const last = result.pagination.total_pages
    if (!signal.aborted && last > 0 && page > last) setPage(last)
    return result
  }, [chatId, page]), revision)

  return { chatId, dialogs, history, select, refresh, setPage }
}
