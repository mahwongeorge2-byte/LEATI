'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';

type Profile = { id: string; username: string };
type Prompt = { id: string; question: string; created_at: string };

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function loadAccount(current: Session | null) {
    if (!supabase || !current?.user) { setProfile(null); setPrompts([]); return; }
    const { data: p } = await supabase.from('profiles').select('id, username').eq('id', current.user.id).maybeSingle();
    setProfile(p);
    if (p) {
      const { data } = await supabase.from('prompts').select('id, question, created_at').eq('owner_id', current.user.id).order('created_at', { ascending: false });
      setPrompts(data ?? []);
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
    else { await loadAccount(session); setNotice('Your LEATI space is ready.'); }
  }

  async function createPrompt(e: FormEvent) {
    e.preventDefault(); if (!supabase || !session) return;
    const clean = question.trim();
    if (clean.length < 5 || clean.length > 140) { setNotice('Keep your question between 5 and 140 characters.'); return; }
    setBusy(true); setNotice('');
    const { data, error } = await supabase.from('prompts').insert({ owner_id: session.user.id, question: clean }).select('id, question, created_at').single();
    setBusy(false);
    if (error) setNotice('Could not create that prompt. Please try again.');
    else { setPrompts(current => [data, ...current]); setQuestion(''); setNotice('Your prompt link is ready to share.'); }
  }

  async function copy(text: string, success: string) {
    try { await navigator.clipboard.writeText(text); setNotice(success); }
    catch { setNotice(text); }
  }

  async function deletePrompt(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from('prompts').delete().eq('id', id);
    if (error) setNotice('Could not delete this prompt.');
    else setPrompts(current => current.filter(p => p.id !== id));
  }

  async function signOut() { if (supabase) await supabase.auth.signOut(); setProfile(null); setPrompts([]); }
  if (!supabase) return <main className="shell"><div className="notice">Supabase configuration is missing. Add the project URL and publishable key in Vercel.</div></main>;

  return <main className="shell">
    <header className="topbar"><Link className="wordmark" href="/">LEATI<span>•</span></Link>{profile ? <Link className="top-note inbox-top-link" href="/inbox">Inbox <span aria-hidden="true">↗</span></Link> : <span className="top-note">A little more honest.</span>}</header>
    {!session ? <section className="hero-grid">
      <div className="hero-copy"><div className="eyebrow"><span className="pulse"/> YOUR SPACE, YOUR RULES</div><h1>Listen. Express.<br/><em>Ask. Talk. Inspire.</em></h1><p className="lead">A simple link where people can leave you thoughtful messages — without putting their name on them.</p>
        <div className="feature-row"><div className="feature-icon">✳</div><div><strong>Anonymous by design</strong><span>Your inbox shows the message, not who sent it.</span></div></div>
        <div className="feature-row"><div className="feature-icon">⌁</div><div><strong>Your inbox stays yours</strong><span>Only you can read and delete messages sent to you.</span></div></div>
        <p className="small-print">Be kind. Don’t share private information or use anonymity to hurt someone.</p>
      </div>
      <section className="auth-card"><div className="card-kicker">GET STARTED</div><h2>{mode === 'signup' ? 'Create your space.' : 'Welcome back.'}</h2><p className="muted">{mode === 'signup' ? 'Your link is just a few steps away.' : 'Your messages are waiting.'}</p>
        <form onSubmit={authenticate} className="stack"><label>Email address<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters"/></label><button className="primary" disabled={busy}>{busy ? 'One moment…' : mode === 'signup' ? 'Create account' : 'Sign in'} <span>↗</span></button></form>
        <p className="switch">{mode === 'signup' ? 'Already have an account?' : 'New to LEATI?'} <button className="text-button" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setNotice(''); }}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button></p>
        {notice && <p className="notice">{notice}</p>}<p className="fine-print">By continuing, you agree to use LEATI respectfully. Keep personal details private.</p>
      </section>
    </section> : !profile ? <section className="setup-card"><div className="eyebrow">ONE LAST THING</div><h1>Claim your<br/><em>corner.</em></h1><p className="lead">Choose a username for your personal message link.</p><form className="stack" onSubmit={createProfile}><label>Your username<div className="username-input"><span>/u/</span><input value={username} onChange={e => setUsername(e.target.value)} minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" required placeholder="yourname"/></div></label><button className="primary" disabled={busy}>{busy ? 'Creating…' : 'Create my link'} <span>↗</span></button></form>{notice && <p className="notice">{notice}</p>}</section> : <section className="dashboard">
      <div className="dash-heading"><div><div className="eyebrow">YOUR LEATI SPACE</div><h1>Hey, <em>{profile.username}.</em></h1><p className="muted">Create a prompt, share it, and collect thoughtful replies.</p></div><button className="ghost" onClick={signOut}>Sign out</button></div>
      <div className="dashboard-actions">
        <div className="share-card"><div><span className="card-kicker">YOUR GENERAL MESSAGE LINK</span><strong>/u/{profile.username}</strong></div><button className="primary compact" onClick={() => void copy(`${window.location.origin}/u/${profile.username}`, 'Your general link has been copied.')}>Copy link ↗</button></div>
        <Link className="inbox-link-card" href="/inbox"><span className="card-kicker">PRIVATE AREA</span><strong>Open your inbox ↗</strong><span>Read and manage your received messages.</span></Link>
      </div>
      <section className="prompt-builder"><div className="card-kicker">MAKE A QUESTION LINK</div><h2>Create your own prompt.</h2><p className="muted">Write a question people can answer anonymously. Keep it respectful and constructive.</p>
        <form className="prompt-form" onSubmit={createPrompt}><label className="sr-only" htmlFor="prompt-question">Your question</label><input id="prompt-question" value={question} onChange={e => setQuestion(e.target.value)} minLength={5} maxLength={140} required placeholder="e.g. What is one thing I should try this year?"/><button className="primary compact" disabled={busy || question.trim().length < 5}>{busy ? 'Creating…' : 'Create prompt ↗'}</button></form>
        <div className="prompt-suggestions"><span>Ideas:</span> “What do you appreciate about me?” · “Suggest one new hobby.” · “What should I learn next?”</div>
      </section>
      <div className="inbox-title"><div><span className="card-kicker">YOUR CREATED LINKS</span><h2>My prompts <span className="count">{prompts.length}</span></h2></div></div>
      {prompts.length ? <div className="prompt-list">{prompts.map(prompt => <article className="prompt-item" key={prompt.id}><p>{prompt.question}</p><div className="prompt-item-actions"><button className="copy-prompt" onClick={() => void copy(`${window.location.origin}/q/${prompt.id}`, 'Prompt link copied. Share it wherever you like.')}>Copy share link ↗</button><button className="delete-button" onClick={() => void deletePrompt(prompt.id)}>Delete</button></div></article>)}</div> : <div className="empty-state"><div className="empty-mark">✳</div><h3>No prompts yet.</h3><p>Create your first question above and share its link.</p></div>}
      {notice && <p className="notice">{notice}</p>}
      <p className="small-print">Your inbox is private. Anonymous messages can still be reported or deleted by you.</p>
    </section>}
    <footer><span>LEATI © 2026</span><span>Keep it kind. Keep it private.</span></footer>
  </main>;
}
