'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Send } from 'lucide-react';

type Conversation = {
  id: string;
  jobId: string;
  jobTitle: string;
  otherParty: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
};
type Message = { id: string; senderId: string; body: string; createdAt: string };

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [userId, setUserId] = useState('');
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadConversation = useCallback(async (id: string) => {
    const response = await fetch(`/api/conversations/${id}`, { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unable to load this conversation.');
    setMessages(result.messages);
    setConversations(current => current.map(conversation => conversation.id === id ? { ...conversation, unreadCount: 0 } : conversation));
  }, []);

  useEffect(() => {
    let active = true;
    const requestedId = new URLSearchParams(window.location.search).get('conversation');
    (async () => {
      try {
        const conversationResponse = await fetch('/api/conversations', { cache: 'no-store' });
        const conversationResult = await conversationResponse.json();
        if (!conversationResponse.ok) throw new Error(conversationResult.error || 'Unable to load messages.');
        if (!active) return;
        setConversations(conversationResult.conversations);
        const initialId = conversationResult.conversations.some((item: Conversation) => item.id === requestedId)
          ? requestedId
          : conversationResult.conversations[0]?.id || '';
        setSelectedId(initialId);
        setUserId(conversationResult.currentUserId);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load messages.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }
    loadConversation(selectedId).catch(cause => setError(cause instanceof Error ? cause.message : 'Unable to load this conversation.'));
  }, [selectedId, loadConversation]);

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId || !draft.trim()) return;
    setSending(true);
    setError('');
    try {
      const response = await fetch(`/api/conversations/${selectedId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: draft }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to send message.');
      setMessages(current => [...current, result.message]);
      setConversations(current => current.map(conversation => conversation.id === selectedId
        ? { ...conversation, lastMessage: result.message.body, lastMessageAt: result.message.createdAt, unreadCount: 0 }
        : conversation));
      setDraft('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  }

  const selected = conversations.find(conversation => conversation.id === selectedId);

  return (
    <main className="container messages-page">
      <Link href="/dashboard" className="messages-back"><ArrowLeft size={16} /> Back to workspace</Link>
      <div className="eyebrow">Private conversations</div>
      <h1>Messages</h1>
      {error && <p role="alert" className="message-error">{error}{error === 'Please log in first.' && <> <Link href="/login?next=/messages">Log in to continue</Link>.</>}</p>}
      {loading && <p role="status" className="muted">Loading messages…</p>}
      {!loading && !error && conversations.length === 0 && <div className="panel muted">Conversations become available when a provider sends an offer on your job.</div>}
      {!loading && conversations.length > 0 && <div className="messages-layout">
        <aside className="conversation-list" aria-label="Conversations">
          {conversations.map(conversation => <button className={`conversation-item${conversation.id === selectedId ? ' selected' : ''}`} key={conversation.id} type="button" onClick={() => setSelectedId(conversation.id)}>
            <strong>{conversation.otherParty}</strong><span>{conversation.jobTitle}</span><small>{conversation.lastMessage}</small>{conversation.unreadCount > 0 && <b>{conversation.unreadCount}</b>}
          </button>)}
        </aside>
        <section className="chat-panel">
          {selected ? <>
            <header className="chat-heading"><div><strong>{selected.otherParty}</strong><span>{selected.jobTitle}</span></div><Link href={`/jobs/${selected.jobId}`}>View job</Link></header>
            <div className="message-history" aria-live="polite">
              {messages.map(message => <div className={`message-bubble${message.senderId === userId ? ' mine' : ''}`} key={message.id}><p>{message.body}</p><small>{new Date(message.createdAt).toLocaleString()}</small></div>)}
              {messages.length === 0 && <p className="muted">Start the conversation with a clear, job-related message.</p>}
            </div>
            <form className="message-form" onSubmit={sendMessage}><textarea className="field" rows={2} maxLength={3000} value={draft} onChange={event => setDraft(event.target.value)} placeholder="Write a message…" aria-label="Write a message" required /><button className="btn btn-primary" type="submit" disabled={sending || !draft.trim()}><Send size={16} />{sending ? 'Sending…' : 'Send'}</button></form>
          </> : <p className="muted">Choose a conversation to view messages.</p>}
        </section>
      </div>}
      <style>{`
        .messages-page{padding-top:42px;padding-bottom:72px}
        .messages-back{display:inline-flex;align-items:center;gap:7px;color:var(--maroon);font-size:14px;font-weight:700}
        .messages-page h1{color:var(--navy);font-size:clamp(34px,5vw,48px);margin:8px 0 24px}
        .messages-layout{display:grid;grid-template-columns:300px minmax(0,1fr);min-height:520px;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#fff}
        .conversation-list{display:grid;align-content:start;border-right:1px solid var(--line);background:#faf9f8}
        .conversation-item{position:relative;display:grid;gap:5px;width:100%;padding:15px;text-align:left;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--slate);cursor:pointer}
        .conversation-item.selected{background:#fff;border-left:3px solid var(--maroon)}
        .conversation-item strong{color:var(--navy)}
        .conversation-item span,.conversation-item small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}
        .conversation-item b{position:absolute;right:12px;top:14px;display:grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:20px;background:var(--teal);color:white;font-size:11px}
        .chat-panel{display:grid;grid-template-rows:auto minmax(200px,1fr) auto;min-width:0}
        .chat-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px;border-bottom:1px solid var(--line)}
        .chat-heading div{display:grid;gap:4px}.chat-heading strong{color:var(--navy)}.chat-heading span{font-size:12px;color:var(--slate)}.chat-heading a{color:var(--maroon);font-size:13px;font-weight:700}
        .message-history{display:flex;flex-direction:column;gap:10px;padding:18px;overflow:auto;max-height:520px}
        .message-bubble{align-self:flex-start;max-width:min(82%,540px);padding:11px 13px;border-radius:12px;background:#f2f3f5}
        .message-bubble.mine{align-self:flex-end;background:#e8f7f4}
        .message-bubble p{margin:0;color:var(--navy);font-size:14px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
        .message-bubble small{display:block;margin-top:6px;color:var(--slate);font-size:10px}
        .message-form{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:10px;padding:14px;border-top:1px solid var(--line)}
        .message-error{color:#7a1d2b}
        @media(max-width:700px){.messages-layout{grid-template-columns:1fr}.conversation-list{grid-template-columns:repeat(2,minmax(0,1fr));border-right:0;border-bottom:1px solid var(--line);max-height:200px;overflow:auto}.conversation-item{padding:12px}.message-history{max-height:55vh}}
        @media(max-width:420px){.conversation-list{grid-template-columns:1fr}.message-form{grid-template-columns:1fr}.message-form .btn{width:100%}}
      `}</style>
    </main>
  );
}
