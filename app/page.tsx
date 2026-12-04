'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';

type Profile = { id: string; username: string };
type Message = { id: string; body: string; created_at: string };

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function loadAccount(current: Session | null) {
    if (!supabase || !current?.user) { setProfile(null); setMessages([]); return; }
    const { data: p } = await supabase.from('profiles').select('id, username').eq('id', current.user.id).maybeSingle();
    setProfile(p);
    if (p) {
      const { data } = await supabase.from('messages').select('id, body, created_at').eq('recipient_id', current.user.id).order('created_at', { ascending: false }).limit(100);
      setMessages(data ?? []);
    }
  }

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); void loadAccount(data.session); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setTimeout(() => { void loadAccount(next); }, 0);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function authenticate(e: FormEvent) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true); setNotice('');
    const result = mode === 'signup'
      ? await supabase.auth.signUp({ email: email.trim(), password })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (result.error) setNotice(result.error.message);
    else if (mode === 'signup' && !result.data.session) setNotice('Check your email to confirm your account, then sign in.');
    else setNotice('You’re in.');
  }

  async function createProfile(e: FormEvent) {
    e.preventDefault(); if (!supabase || !session) return;
    const clean = username.toLowerCase().trim();
    if (!/^[a-z0-9_]{3,24}$/.test(clean)) { setNotice('Use 3–24 letters, numbers, or underscores.'); return; }
    setBusy(true); setNotice('');
    const { error } = await supabase.from('profiles').insert({ id: session.user.id, username: clean });
    setBusy(false);
    if (error) setNotice(error.code === '23505' ? 'That username is already taken.' : error.message);
    else { await loadAccount(session); setNotice('Your LEATI link is ready.'); }
  }

  async function removeMessage(id: string) {
    if (!supabase || !session) return;
    const { error } = await supabase.from('messages').delete().eq('id', id);
    if (error) setNotice(error.message); else setMessages(current => current.filter(m => m.id !== id));
  }

  async function signOut() { if (supabase) await supabase.auth.signOut(); setProfile(null); setMessages([]); }
  async function copyLink() {
    const link = `${window.location.origin}/u/${profile?.username}`;
    try { await navigator.clipboard.writeText(link); setNotice('Your link has been copied.'); }
    catch { setNotice(link); }
  }

  if (!supabase) return <main className="shell"><div className="notice">Supabase configuration is missing. Add the project URL and publishable key in Vercel.</div></main>;

  return <main className="shell">
    <header className="topbar"><Link className="wordmark" href="/">LEATI<span>•</span></Link><span className="top-note">A little more honest.</span></header>
    {!session ? <section className="hero-grid">
      <div className="hero-copy"><div className="eyebrow"><span className="pulse"/> YOUR SPACE, YOUR RULES</div><h1>Say it without<br/><em>the spotlight.</em></h1><p className="lead">A simple link where people can leave you honest messages — without putting their name on them.</p>
        <div className="feature-row"><div className="feature-icon">✳</div><div><strong>Anonymous by design</strong><span>Your inbox shows the message, not who sent it.</span></div></div>
        <div className="feature-row"><div className="feature-icon">⌁</div><div><strong>Your inbox stays yours</strong><span>Only you can read and delete messages sent to you.</span></div></div>
        <p className="small-print">Be kind. Don’t share private information or use anonymity to hurt someone.</p>
      </div>
      <section className="auth-card"><div className="card-kicker">GET STARTED</div><h2>{mode === 'signup' ? 'Create your space.' : 'Welcome back.'}</h2><p className="muted">{mode === 'signup' ? 'Your link is just a few steps away.' : 'Your messages are waiting.'}</p>
        <form onSubmit={authenticate} className="stack"><label>Email address<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters"/></label><button className="primary" disabled={busy}>{busy ? 'One moment…' : mode === 'signup' ? 'Create account' : 'Sign in'} <span>↗</span></button></form>
        <p className="switch">{mode === 'signup' ? 'Already have an account?' : 'New to LEATI?'} <button className="text-button" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setNotice(''); }}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button></p>
        {notice && <p className="notice">{notice}</p>}
        <p className="fine-print">By continuing, you agree to use LEATI respectfully. Keep personal details private.</p>
      </section>
    </section> : !profile ? <section className="setup-card"><div className="eyebrow">ONE LAST THING</div><h1>Claim your<br/><em>corner.</em></h1><p className="lead">Choose a username for your personal message link.</p><form className="stack" onSubmit={createProfile}><label>Your username<div className="username-input"><span>leati.app/u/</span><input value={username} onChange={e => setUsername(e.target.value)} minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" required placeholder="yourname"/></div></label><button className="primary" disabled={busy}>{busy ? 'Creating…' : 'Create my link'} <span>↗</span></button></form>{notice && <p className="notice">{notice}</p>}</section> : <section className="dashboard">
      <div className="dash-heading"><div><div className="eyebrow">YOUR PRIVATE INBOX</div><h1>Hey, <em>{profile.username}.</em></h1><p className="muted">Your space is ready. Share your link when you want to.</p></div><button className="ghost" onClick={signOut}>Sign out</button></div>
      <div className="share-card"><div><span className="card-kicker">YOUR PERSONAL LINK</span><strong>leati.app/u/{profile.username}</strong></div><button className="primary compact" onClick={copyLink}>Copy link ↗</button></div>
      {notice && <p className="notice">{notice}</p>}
      <div className="inbox-title"><div><span className="card-kicker">THE GOOD STUFF</span><h2>Your messages <span className="count">{messages.length}</span></h2></div><span className="muted">Newest first</span></div>
      {messages.length ? <div className="message-list">{messages.map(message => <article className="message-card" key={message.id}><div className="message-meta"><span>ANONYMOUS NOTE</span><time>{new Date(message.created_at).toLocaleString()}</time></div><p>{message.body}</p><button className="delete-button" onClick={() => removeMessage(message.id)}>Delete message</button></article>)}</div> : <div className="empty-state"><div className="empty-mark">✳</div><h3>It’s quiet in here.</h3><p>Share your link and your first message will show up here.</p></div>}
      <p className="small-print">You control your inbox. Delete anything you don’t want to keep.</p>
    </section>}
    <footer><span>LEATI © 2026</span><span>Keep it kind. Keep it private.</span></footer>
  </main>;
}
