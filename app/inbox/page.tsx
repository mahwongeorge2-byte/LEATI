'use client';
import { useEffect,useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
type Thread={thread_id:string;prompt_question:string|null;last_message:string;last_at:string};
export default function InboxPage(){
 const [session,setSession]=useState<Session|null>(null);const [threads,setThreads]=useState<Thread[]>([]);const [loading,setLoading]=useState(true);const [notice,setNotice]=useState('');
 useEffect(()=>{const client=supabase;if(!client){setLoading(false);return;}let alive=true;
 async function load(current:Session|null){if(!current?.user){if(alive){setSession(null);setThreads([]);setLoading(false);}return;}
 const {data,error}=await client.rpc('list_owner_conversations');if(!alive)return;setSession(current);setThreads(data??[]);if(error)setNotice('Could not load conversations.');setLoading(false);}
 client.auth.getSession().then(({data})=>void load(data.session));const {data:listener}=client.auth.onAuthStateChange((_e,next)=>{setLoading(true);setTimeout(()=>void load(next),0);});
 return()=>{alive=false;listener.subscription.unsubscribe();};},[]);
 return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">LEATI<span>•</span></Link><Link className="top-note back-link" href="/">← Back to your space</Link></header>
 <section className="inbox-page"><div className="eyebrow">PRIVATE AREA</div><h1>Your <em>inbox.</em></h1><p className="lead">Your conversations, all in one place. Only your signed-in account can open them.</p>
 {!session&&!loading?<div className="empty-state"><h3>Sign in to open your inbox.</h3><Link className="primary inline-primary" href="/">Go to sign in ↗</Link></div>:loading?<div className="empty-state"><p>Loading conversations…</p></div>:threads.length?<><div className="inbox-title"><h2>Conversations <span className="count">{threads.length}</span></h2></div><div className="message-list">{threads.map(t=><Link className="message-card thread-card" href={'/c/'+t.thread_id} key={t.thread_id}><div className="message-meta"><span>ANONYMOUS CONVERSATION</span><time>{new Date(t.last_at).toLocaleString()}</time></div><strong>{t.prompt_question||'Your message link'}</strong><p>{t.last_message}</p><span className="copy-prompt">Open conversation ↗</span></Link>)}</div></>:<div className="empty-state"><div className="empty-mark">✳</div><h3>No conversations yet.</h3><p>Share one of your prompt links to receive messages.</p><Link href="/" className="copy-prompt">Create a prompt ↗</Link></div>}
 {notice&&<p className="notice">{notice}</p>}</section><footer><span>LEATI © 2026</span><span>Your conversations stay private.</span></footer></main>;
}
