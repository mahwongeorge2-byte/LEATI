'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function PromptPage() {
  const params = useParams<{ id: string }>();
  const id = String(params.id ?? '');
  const [question, setQuestion] = useState('');
  const [username, setUsername] = useState('');
  const [recipientId, setRecipientId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'sent'>('loading');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!supabase || !id) { setStatus('missing'); return; }
      const { data: prompt } = await supabase.from('prompts').select('question, owner_id').eq('id', id).maybeSingle();
      if (!alive) return;
      if (!prompt) { setStatus('missing'); return; }
      const { data: profile } = await supabase.from('profiles').select('username').eq('id', prompt.owner_id).maybeSingle();
      if (!alive) return;
      if (!profile) { setStatus('missing'); return; }
      setQuestion(prompt.question); setUsername(profile.username); setRecipientId(prompt.owner_id); setStatus('ready');
    }
    void load(); return () => { alive = false; };
  }, [id]);

  async function send(e: FormEvent) {
    e.preventDefault(); if (!supabase || !recipientId || busy) return;
    const body = message.trim();
    if (body.length < 1 || body.length > 500) { setNotice('Keep your reply between 1 and 500 characters.'); return; }
    setBusy(true); setNotice('');
    const { error } = await supabase.from('messages').insert({ recipient_id: recipientId, prompt_id: id, body });
    setBusy(false);
    if (error) setNotice('That reply could not be sent. Please try again in a moment.');
    else { setMessage(''); setStatus('sent'); }
  }

  return <main className="shell send-shell"><header className="topbar"><Link className="wordmark" href="/">LEATI<span>•</span></Link><span className="top-note">A question, without a name.</span></header>
    <section className="send-card"><div className="eyebrow"><span className="pulse"/> ANONYMOUS PROMPT</div>
      {status === 'loading' && <><h1>Just a second…</h1><p className="muted">Loading this question.</p></>}
      {status === 'missing' && <><h1>This link<br/><em>isn’t here.</em></h1><p className="lead">This prompt may have been removed. Check the link and try again.</p><Link className="primary inline-primary" href="/">Go to LEATI ↗</Link></>}
      {status === 'sent' && <div className="success-state"><div className="success-mark">✓</div><h1>Reply <em>sent.</em></h1><p className="lead">Your answer was sent anonymously. Thanks for keeping it thoughtful.</p><button className="primary" onClick={() => { setStatus('ready'); setNotice(''); }}>Send another reply</button></div>}
      {status === 'ready' && <><div className="recipient">A question from <strong>@{username}</strong></div><h1 className="prompt-question">{question}</h1><p className="lead">Write a thoughtful reply. Your name won’t be attached.</p><form className="stack" onSubmit={send}><label>Your reply<textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={500} required placeholder="Write your answer…" rows={6}/></label><div className="char-count">{message.length}/500</div><button className="primary" disabled={busy || !message.trim()}>{busy ? 'Sending…' : 'Send anonymously'} <span>↗</span></button></form>{notice && <p className="notice">{notice}</p>}<p className="fine-print">Don’t send insults, threats, or anyone’s private information. The recipient can delete messages.</p></>}
    </section><footer><span>LEATI © 2026</span><span>Anonymous doesn’t mean consequence-free.</span></footer>
  </main>;
}
