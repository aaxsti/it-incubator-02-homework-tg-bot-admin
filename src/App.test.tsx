import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { App } from './App'
import type { Contact } from './api'

const person = { chat_id: 42, display_name: 'Анна', username: 'anna' }
const other = { chat_id: 81, display_name: null, username: null }
function message(id: number, owner: Contact = person, role = 'user') {
  return { ...owner, id, role, sent_at: '2026-12-22T12:30:00.000Z', message_text: 'Текст ' + id }
}
const dialogs = { dialogs: [
  { ...person, last_message: message(12, person, 'assistant') },
  { ...other, last_message: message(11, other) },
] }
function historyPage(page: number, total: number, messages: unknown[]) {
  return { messages, pagination: { page, page_size: 5, total_messages: total, total_pages: Math.ceil(total / 5) } }
}
function respond(routes: Record<string, unknown>) {
  vi.stubEnv('VITE_API_BASE_URL', '/api/')
  vi.stubGlobal('fetch', async (url: string) => {
    const body = routes[url.slice('/api/'.length)]
    if (typeof body === 'function') return Response.json(body())
    return body instanceof Promise ? body : Response.json(body ?? {}, { status: body ? 200 : 500 })
  })
}
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  window.history.replaceState(null, '', '/')
})

it('показывает ошибку без адреса API и не отправляет запросы', async () => {
  vi.stubEnv('VITE_API_BASE_URL', '')
  const fetch = vi.fn().mockRejectedValue(new Error('Unexpected fetch'))
  vi.stubGlobal('fetch', fetch)
  render(<App />)
  await within(screen.getByRole('main')).findByRole('alert')
  expect(fetch).not.toHaveBeenCalled()
})

it('показывает общую ленту в порядке API и сохраняет диалог при переходе на старые страницы', async () => {
  window.history.replaceState(null, '', '/?page=3&extra=1')
  respond({
    'get-dialogs': dialogs,
    'get-messages?page=1': historyPage(1, 12, [message(8), message(9), message(10), message(11, other), message(12, person, 'assistant')]),
    'get-messages?chat_id=42&page=1': historyPage(1, 6, [message(4), message(5), message(6), message(7), message(12, person, 'assistant')]),
    'get-messages?chat_id=42&page=2': historyPage(2, 6, [message(1)]),
  })
  render(<App />)
  const feed = within(screen.getByRole('main'))
  await feed.findByText('Текст 12')
  expect(location.search).toBe('')
  expect(feed.getAllByText(/^Текст/).map(el => el.textContent)).toEqual(['Текст 8', 'Текст 9', 'Текст 10', 'Текст 11', 'Текст 12'])
  expect(feed.getByText(/Бот.*Анна/)).toBeTruthy()
  fireEvent.click(await screen.findByRole('button', { name: /Анна/ }))
  await feed.findByText('Страница 1 из 2')
  expect(location.search).toBe('?chat_id=42')
  fireEvent.click(screen.getByRole('button', { name: 'К более старым' }))
  await feed.findByText('Текст 1')
  fireEvent.click(screen.getByRole('button', { name: 'Обновить' }))
  await feed.findByText('Страница 1 из 2')
  expect(location.search).toBe('?chat_id=42')
})

it('различает одноимённые диалоги без username в сообщениях пользователя и бота', async () => {
  const first = { ...person, username: null }
  const second = { ...first, chat_id: 81 }
  respond({
    'get-dialogs': { dialogs: [
      { ...second, last_message: message(2, second, 'assistant') },
      { ...first, last_message: message(1, first) },
    ] },
    'get-messages?page=1': historyPage(1, 2, [message(1, first), message(2, second, 'assistant')]),
  })
  render(<App />)
  const feed = within(screen.getByRole('main'))
  await feed.findByText('Текст 2')
  expect(feed.getByText('Анна · 42')).toBeTruthy()
  expect(feed.getByText('Бот → Анна · 81')).toBeTruthy()
  expect(await screen.findByRole('button', { name: /Анна · 81/ })).toBeTruthy()
  expect(screen.getByRole('button', { name: /Анна · 42/ })).toBeTruthy()
})

it('открывает ссылку на диалог, исправляет вышедшую за пределы страницу и обрабатывает Назад', async () => {
  window.history.replaceState(null, '', '/?chat_id=81&page=2')
  let total = 6
  respond({
    'get-dialogs': dialogs,
    'get-messages?chat_id=81&page=1': () => historyPage(1, total,
      total === 1 ? [message(11, other)] : [2, 3, 4, 5, 11].map(id => message(id, other))),
    'get-messages?chat_id=81&page=2': historyPage(2, 1, []),
    'get-messages?page=1': historyPage(1, 0, []),
  })
  render(<App />)
  await screen.findByText('Страница 1 из 2')
  expect(location.search).toBe('?chat_id=81')
  total = 1
  fireEvent.click(screen.getByRole('button', { name: 'К более старым' }))
  await screen.findByText('Страница 1 из 1')
  total = 6
  fireEvent.click(screen.getByRole('button', { name: /Все диалоги/ }))
  await screen.findByText('Сообщений пока нет')
  expect(location.search).toBe('')
  expect(screen.queryByRole('button', { name: 'К более старым' })).toBeNull()
  window.history.back()
  await screen.findByText('Страница 1 из 2')
})

it('отбрасывает поздний ответ предыдущего диалога', async () => {
  let finish!: (response: Response) => void
  const slow = new Promise<Response>(resolve => { finish = resolve })
  respond({ 'get-dialogs': dialogs, 'get-messages?page=1': slow,
    'get-messages?chat_id=42&page=1': historyPage(1, 1, [message(7)]) })
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: /Анна/ }))
  await screen.findByText('Текст 7')
  await act(async () => { finish(Response.json(historyPage(1, 1, [message(3)]))) })
  expect(screen.queryByText('Текст 3')).toBeNull()
  expect(screen.getByText('Текст 7')).toBeTruthy()
})

it.each([
  ['повтор id сообщения', [message(1), message(1, other)]],
  ['нарушение порядка сообщений при одинаковом времени', [message(2), message(1)]],
  ['нарушение хронологии', [message(1), { ...message(2), sent_at: '2026-12-21T12:30:00Z' }]],
  ['дата без времени', [{ ...message(1), sent_at: '2026-12-22' }]],
  ['локальное время', [{ ...message(1), sent_at: '2026-12-22T12:30:00' }]],
  ['ненулевое смещение', [{ ...message(1), sent_at: '2026-12-22T12:30:00+03:00' }]],
  ['несуществующая дата', [{ ...message(1), sent_at: '2026-02-29T12:30:00Z' }]],
  ['username с префиксом', [{ ...message(1), username: '@anna' }]],
  ['слишком длинное имя', [{ ...message(1), display_name: 'я'.repeat(101) }]],
] as const)('показывает ошибку истории при нарушении контракта — %s', async (_, messages) => {
  respond({ 'get-dialogs': dialogs, 'get-messages?page=1': historyPage(1, messages.length, [...messages]) })
  render(<App />)
  expect(await within(screen.getByRole('main')).findByRole('alert')).toBeTruthy()
  expect(screen.getByRole('button', { name: /Анна/ })).toBeTruthy()
})

it.each([
  ['повтор chat_id', { ...other, chat_id: person.chat_id, last_message: message(11) }],
  ['повтор id последнего сообщения', { ...other, last_message: message(12, other) }],
  ['нарушение порядка диалогов', { ...other, last_message: message(13, other) }],
  ['неверное время последнего сообщения', { ...other, last_message: { ...message(11, other), sent_at: '12/22/2026' } }],
] as const)('показывает ошибку списка при нарушении контракта — %s', async (_, invalid) => {
  respond({
    'get-dialogs': { dialogs: [dialogs.dialogs[0], invalid] },
    'get-messages?page=1': historyPage(1, 1, [message(1)]),
  })
  render(<App />)
  expect(await within(screen.getByRole('complementary')).findByRole('alert')).toBeTruthy()
  expect(screen.getByText('Текст 1')).toBeTruthy()
})

it('сохраняет список при некорректном JSON истории', async () => {
  respond({ 'get-dialogs': dialogs, 'get-messages?page=1': historyPage(1, 1, [{ role: 'bad' }]) })
  render(<App />)
  await screen.findByText('Не удалось загрузить данные, попробуйте позже')
  expect(screen.getByRole('button', { name: /Анна/ })).toBeTruthy()
})

it('показывает историю при сбое списка и некорректном chat_id', async () => {
  window.history.replaceState(null, '', '/?chat_id=-1')
  respond({ 'get-messages?page=1': historyPage(1, 1, [message(3)]) })
  render(<App />)
  await screen.findByText('Не удалось загрузить данные, попробуйте позже')
  expect(screen.getByText('Текст 3')).toBeTruthy()
})

it('отличает потерянные сообщения от пустого журнала и повторяет загрузку', async () => {
  let available = false
  respond({
    'get-dialogs': { dialogs: [] },
    'get-messages?page=1': () => historyPage(1, available ? 0 : 3, []),
  })
  render(<App />)
  await screen.findByRole('alert')
  available = true
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  await screen.findByText('Сообщений пока нет')
})
