import { Fragment, useState } from 'react'
import type { Contact, HistoryPage } from './api'
import { Icon } from './icon'

const time = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' })
const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })

export function timestamp(iso: string) {
  const value = new Date(iso)
  return value.toDateString() === new Date().toDateString() ? time.format(value) : shortDate.format(value)
}

function nameOf(person: Contact) {
  return person.display_name?.trim() || (person.username ? '@' + person.username : String(person.chat_id))
}

export function dialogName(person: Contact) {
  const name = nameOf(person)
  return person.display_name?.trim() && !person.username ? name + ' · ' + person.chat_id : name
}

function label(person: Contact, all: boolean) {
  if (person.display_name?.trim() && person.username) return nameOf(person) + ' @' + person.username
  return all ? dialogName(person) : nameOf(person)
}

export function Avatar({ person }: { person: Contact }) {
  const initials = nameOf(person).replace(/^@/, '').split(/\s+/).slice(0, 2)
    .map(word => Array.from(word)[0]).join('').toUpperCase()
  return <span aria-hidden="true" className={'portrait tone-' + person.chat_id % 4}>{initials}</span>
}

function BotPhoto({ url, text }: { url: string; text: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <p>{text}</p>
  return <img src={url} alt="Фото собаки" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
}

function messageContent(text: string, bot: boolean) {
  const url = bot && /^\[фото\] (https:\/\/\S+)$/i.exec(text)?.[1]
  if (url && URL.canParse(url)) return <BotPhoto key={url} url={url} text={text} />
  return <p>{text}</p>
}

export function History({ data, all, onPage }: {
  data: HistoryPage
  all: boolean
  onPage: (page: number) => void
}) {
  const { page, total_pages } = data.pagination
  if (!total_pages) return <div className="notice" role="status">
    <Icon name="conversations" size={32} />Сообщений пока нет
  </div>
  let previous = ''
  return <>
    <section key={page} aria-label="Сообщения" className="feed">
      <div className="thread">
        {data.messages.map(message => {
          const bot = message.role === 'assistant'
          const sent = new Date(message.sent_at)
          const day = date.format(sent)
          const showDate = day !== previous
          previous = day
          return <Fragment key={message.id}>
            {showDate && <div className="day"><Icon name="calendar" size={14} />{day}</div>}
            <article className={bot ? 'chat chat-end' : 'chat chat-start'}>
              <div className="chat-image">
                {bot ? <span className="portrait robot"><Icon name="bot" /></span> : <Avatar person={message} />}
              </div>
              <div className="chat-header">
                {bot && !all ? 'Бот' : (bot ? 'Бот → ' : '') + label(message, all)}
              </div>
              <div className="chat-bubble">
                {messageContent(message.message_text, bot)}
                <time dateTime={message.sent_at} title={sent.toLocaleString('ru-RU')}>{time.format(sent)}</time>
              </div>
            </article>
          </Fragment>
        })}
      </div>
    </section>
    <nav className="pages" aria-label="Страницы истории">
      <button className="btn" aria-label="На первую страницу" title="На первую страницу"
        disabled={page <= 1} onClick={() => onPage(1)}>
        <Icon name="first" />
      </button>
      <button className="btn" aria-label="К более новым" title="К более новым"
        disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <Icon name="left" />
      </button>
      <span aria-live="polite">{page} из {total_pages}</span>
      <button className="btn" aria-label="К более старым" title="К более старым"
        disabled={page >= total_pages} onClick={() => onPage(page + 1)}>
        <Icon name="right" />
      </button>
    </nav>
  </>
}
