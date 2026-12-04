'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';

type Message = { id: string; body: string; created_at: string; prompt_id: string | null };

export default function InboxPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let alive = true;
    async function load(current: Session | null) {
      if (!current?.user) { if (alive) { setSession(null); setMessages([]); setLoading(false); } return; }
      const { data, error } = await supabase.from('messages').select('id, body, created_at, prompt_id').eq('recipient_id', current.user.id).order('created_at', { ascending: false }).limit(100);
      if (!alive) return;
      setSession(current); setMessages(data ?? []);
      if (error) setNotice('Could not load messages. Refresh and try again.');
      setLoading(false);
    }
    supabase.auth.getSession().then(({ data }) => void load(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => { setLoading(true); setTimeout(() => void load(next), 0); });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  async function removeMessage(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from('messages').delete().eq('id', id);
    if (error) setNotice('Could not delete that message.');
    else setMessages(current => current.filter(message => message.id !== id));
  }

  return <main className="shell">
    <header className="topbar"><Link className="wordmark" href="/">LEATI<span>•</span></Link><Link className="top-note back-link" href="/">← Back to your space</Link></header>
    <section className="inbox-page">
      <div className="eyebrow">PRIVATE AREA</div><h1>Your <em>inbox.</em></h1><p className="lead">Only your signed-in account can read and manage these messages.</p>
      {!session && !loading ? <div className="empty-state"><h3>Sign in to open your inbox.</h3><p>Your messages are private to your account.</p><Link className="primary inline-primary" href="/">Go to sign in ↗</Link></div> : loading ? <div className="empty-state"><p>Loading your inbox…</p></div> : messages.length ? <><div className="inbox-title"><h2>Received messages <span className="count">{messages.length}</span></h2><span className="muted">Newest first</span></div><div className="message-list">{messages.map(message => <article className="message-card" key={message.id}><div className="message-meta"><span>ANONYMOUS NOTE</span><time>{new Date(message.created_at).toLocaleString()}</time></div><p>{message.body}</p><button className="delete-button" onClick={() => void removeMessage(message.id)}>Delete message</button></article>)}</div></> : <div className="empty-state"><div className="empty-mark">✳</div><h3>It’s quiet in here.</h3><p>Share one of your prompt links to start receiving replies.</p><Link href="/" className="copy-prompt">Create a prompt ↗</Link></div>}
      {notice && <p className="notice">{notice}</p>}
    </section>
    <footer><span>LEATI © 2026</span><span>Your messages stay yours.</span></footer>
  </main>;
}
