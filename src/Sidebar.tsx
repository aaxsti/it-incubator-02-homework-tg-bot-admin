import type { Dialog } from './api'
import { Avatar, dialogName, timestamp } from './History'
import { Icon } from './Icon'

export function Sidebar({ dialogs, selected, onSelect, onClose }: {
  dialogs?: Dialog[]
  selected: number | null
  onSelect: (id: number | null) => void
  onClose: () => void
}) {
  return <>
    <header className="brand">
      <span className="logo"><Icon name="plane" size={23} /></span>
      <div>Telegram-бот<small>История переписки</small></div>
      <button className="btn mobile" aria-label="Закрыть список" onClick={onClose}><Icon name="close" /></button>
    </header>
    <nav className="list" aria-label="Диалоги">
      <button className="contact all" aria-current={selected === null} onClick={() => onSelect(null)}>
        <Icon name="conversations" />Все диалоги
        {dialogs && <span className="count">{dialogs.length}</span>}
      </button>
      {dialogs?.map(person => {
        const last = person.last_message
        return <button key={person.chat_id} className="contact" aria-current={selected === person.chat_id}
          onClick={() => onSelect(person.chat_id)}>
          <Avatar person={person} />
          <span className="details">
            <strong>{dialogName(person)}</strong>
            {person.display_name && person.username && <span className="username">@{person.username}</span>}
            <span className="preview">{last.role === 'assistant' && 'Бот: '}{last.message_text}</span>
          </span>
          <time dateTime={last.sent_at} title={new Date(last.sent_at).toLocaleString('ru-RU')}>{timestamp(last.sent_at)}</time>
        </button>
      })}
    </nav>
  </>
}
