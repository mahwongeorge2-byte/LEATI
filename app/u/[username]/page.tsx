'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function SendPage() {
  const params = useParams<{ username: string }>();
  const username = String(params.username ?? '').toLowerCase();
  const [recipientId, setRecipientId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'sent'>('loading');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!supabase || !username) { setStatus('missing'); return; }
      const { data } = await supabase.from('profiles').select('id').eq('username', username).maybeSingle();
      if (!alive) return;
      if (data) { setRecipientId(data.id); setStatus('ready'); } else setStatus('missing');
    }
    void load(); return () => { alive = false; };
  }, [username]);

  async function send(e: FormEvent) {
    e.preventDefault(); if (!supabase || !recipientId || busy) return;
    const body = message.trim();
    if (body.length < 1 || body.length > 500) { setNotice('Keep your message between 1 and 500 characters.'); return; }
    setBusy(true); setNotice('');
    const { error } = await supabase.from('messages').insert({ recipient_id: recipientId, body });
    setBusy(false);
    if (error) setNotice('That message could not be sent. Please try again in a moment.');
    else { setMessage(''); setStatus('sent'); }
  }

  return <main className="shell send-shell"><header className="topbar"><Link className="wordmark" href="/">LEATI<span>•</span></Link><span className="top-note">A note, without a name.</span></header>
    <section className="send-card"><div className="eyebrow"><span className="pulse"/> ANONYMOUS MESSAGE</div>
      {status === 'loading' && <><h1>Just a second…</h1><p className="muted">Finding this LEATI space.</p></>}
      {status === 'missing' && <><h1>This link<br/><em>isn’t here.</em></h1><p className="lead">We couldn’t find that username. Check the link and try again.</p><Link className="primary inline-primary" href="/">Go to LEATI ↗</Link></>}
      {(status === 'ready' || status === 'sent') && <><div className="recipient">A message for <strong>@{username}</strong></div>{status === 'sent' ? <div className="success-state"><div className="success-mark">✓</div><h1>Message <em>sent.</em></h1><p className="lead">Your note is on its way. It’ll arrive without your name attached.</p><button className="primary" onClick={() => { setStatus('ready'); setNotice(''); }}>Send another message</button></div> : <><h1>Leave a little<br/><em>honesty.</em></h1><p className="lead">Your message is anonymous. Make it thoughtful.</p><form className="stack" onSubmit={send}><label>Your message<textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={500} required placeholder="Write what you want them to know…" rows={6}/></label><div className="char-count">{message.length}/500</div><button className="primary" disabled={busy || !message.trim()}>{busy ? 'Sending…' : 'Send anonymously'} <span>↗</span></button></form>{notice && <p className="notice">{notice}</p>}<p className="fine-print">Don’t send threats, harassment, or anyone’s private information. Messages may be deleted by the recipient.</p></>}</>}
    </section><footer><span>LEATI © 2026</span><span>Anonymous doesn’t mean consequence-free.</span></footer>
  </main>;
}
