export interface Contact {
  chat_id: number
  display_name: string | null
  username: string | null
}

interface Entry {
  id: number
  role: 'user' | 'assistant'
  message_text: string
  sent_at: string
}

export interface Dialog extends Contact {
  last_message: Entry
}

export type Message = Entry & Contact
export interface HistoryPage {
  messages: Message[]
  pagination: { page: number; page_size: number; total_messages: number; total_pages: number }
}

const base = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV
  ? 'http://127.0.0.1:54321/functions/v1' : '')).replace(/\/+$/, '')

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0

const nullableText = (value: unknown) => value === null || typeof value === 'string'

function contact(value: unknown): value is Contact {
  return record(value) && positive(value.chat_id) &&
    nullableText(value.display_name) && nullableText(value.username)
}

function entry(value: unknown): value is Entry {
  return record(value) && positive(value.id) &&
    (value.role === 'user' || value.role === 'assistant') &&
    typeof value.message_text === 'string' &&
    typeof value.sent_at === 'string' && Number.isFinite(Date.parse(value.sent_at))
}

function dialog(value: unknown): value is Dialog {
  return record(value) && entry(value.last_message) && contact(value)
}

async function request(path: string, signal: AbortSignal): Promise<unknown> {
  if (!base) throw new Error('Missing VITE_API_BASE_URL')
  const response = await fetch(base + path, { signal })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  return response.json()
}

export async function getDialogs(signal: AbortSignal): Promise<Dialog[]> {
  const data = await request('/get-dialogs', signal)
  if (!record(data) || !Array.isArray(data.dialogs) || !data.dialogs.every(dialog)) {
    throw new Error('Invalid dialogs')
  }
  return data.dialogs
}

export async function getMessages(chatId: number | null, page: number, signal: AbortSignal): Promise<HistoryPage> {
  const params = new URLSearchParams()
  if (chatId !== null) params.set('chat_id', String(chatId))
  params.set('page', String(page))
  const data = await request('/get-messages?' + params, signal)
  if (!record(data) || !Array.isArray(data.messages) ||
      !data.messages.every((item): item is Message =>
        contact(item) && entry(item) && (chatId === null || item.chat_id === chatId))) {
    throw new Error('Invalid messages')
  }
  const p = data.pagination
  if (!record(p) || p.page !== page || p.page_size !== 5 ||
      typeof p.total_messages !== 'number' || !Number.isSafeInteger(p.total_messages) ||
      p.total_messages < 0 || p.total_pages !== Math.ceil(p.total_messages / 5) ||
      data.messages.length !== Math.max(0, Math.min(5, p.total_messages - (page - 1) * 5))) {
    throw new Error('Invalid pagination')
  }
  return { messages: data.messages, pagination: {
    page, page_size: 5, total_messages: p.total_messages, total_pages: p.total_pages,
  } }
}
