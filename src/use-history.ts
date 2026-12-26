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

function positiveParam(params: URLSearchParams, name: string) {
  const values = params.getAll(name)
  const raw = values[0]
  return values.length === 1 && raw && /^[1-9]\d*$/.test(raw) && Number.isSafeInteger(Number(raw))
    ? Number(raw) : null
}

function readLocation() {
  const params = new URLSearchParams(location.search)
  return { chatId: positiveParam(params, 'chat_id'), page: positiveParam(params, 'page') ?? 1 }
}

function writeLocation(chatId: number | null, page: number, replace: boolean) {
  const url = new URL(location.href)
  url.search = ''
  if (chatId !== null) url.searchParams.set('chat_id', String(chatId))
  if (page > 1) url.searchParams.set('page', String(page))
  if (url.href === location.href) return
  if (replace) window.history.replaceState(window.history.state, '', url)
  else window.history.pushState(null, '', url)
}

export function useHistory() {
  const [{ chatId, page }, setPosition] = useState(readLocation)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    function restore() {
      const position = readLocation()
      writeLocation(position.chatId, position.page, true)
      setPosition(position)
    }
    restore()
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])

  function select(id: number | null) {
    writeLocation(id, 1, false)
    setPosition({ chatId: id, page: 1 })
  }

  function setPage(next: number) {
    writeLocation(chatId, next, false)
    setPosition({ chatId, page: next })
  }

  function retry() {
    setRevision(value => value + 1)
  }

  function refresh() {
    setPage(1)
    retry()
  }

  const dialogs = useRequest(getDialogs, revision)
  const history = useRequest(useCallback(async (signal: AbortSignal) => {
    const result = await getMessages(chatId, page, signal)
    const last = result.pagination.total_pages || 1
    if (!signal.aborted && page > last) {
      writeLocation(chatId, last, true)
      setPosition({ chatId, page: last })
    }
    return result
  }, [chatId, page]), revision)

  return { chatId, dialogs, history, select, refresh, retry, setPage }
}
