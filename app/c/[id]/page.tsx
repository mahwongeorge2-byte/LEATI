'use client';
import {FormEvent,useEffect,useState} from 'react';
import Link from 'next/link';
import {useParams} from 'next/navigation';
import {supabase} from '@/lib/supabase';
import type {Session} from '@supabase/supabase-js';
type Msg={id:string;sender_role:'owner'|'visitor';body:string;created_at:string};
export default function ConversationPage(){
 const params=useParams<{id:string}>();const id=String(params.id??'');
 const [session,setSession]=useState<Session|null>(null);const [token,setToken]=useState<string|null>(null);const [messages,setMessages]=useState<Msg[]>([]);
 const [body,setBody]=useState('');const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false);const [notice,setNotice]=useState('');
 async function load(access:string|null){const client=supabase;if(!client)return;const {data:{session:current}}=await client.auth.getSession();setSession(current);
  const {data,error}=await client.rpc('get_conversation',{p_thread_id:id,p_access_token:access});if(error){setNotice('This private conversation link is invalid or unavailable.');setLoading(false);return;}
  setMessages(data??[]);setLoading(false);
 }
 useEffect(()=>{const client=supabase;if(!client||!id){setLoading(false);return;}const hash=typeof window!=='undefined'?new URLSearchParams(window.location.hash.slice(1)).get('token'):null;const stored=hash||window.localStorage.getItem('leati-thread-'+id);if(hash)window.localStorage.setItem('leati-thread-'+id,hash);setToken(stored);void load(stored);},[id]);
 async function send(e:FormEvent){e.preventDefault();const client=supabase;if(!client||!body.trim()||busy)return;setBusy(true);setNotice('');
  const {error}=await client.rpc('reply_to_conversation',{p_thread_id:id,p_access_token:token,p_body:body.trim()});setBusy(false);
  if(error){setNotice('Could not send your reply.');return;}setBody('');await load(token);
 }
 async function copyLink(){const url=window.location.origin+'/c/'+id+(token?'#token='+token:'');try{await navigator.clipboard.writeText(url);setNotice('Private conversation link copied.');}catch{setNotice(url);}}
 return <main className="shell"><header className="topbar"><Link className="wordmark" href="/">LEATI<span>•</span></Link><Link className="top-note back-link" href={session?'/inbox':'/'}>← {session?'Back to inbox':'Back to LEATI'}</Link></header>
 <section className="inbox-page conversation-page"><div className="eyebrow">PRIVATE CONVERSATION</div><h1>One thread.<br/><em>Two sides.</em></h1><p className="lead">The account owner and the original visitor can reply here. The visitor stays anonymous.</p>
 {loading?<div className="empty-state">Loading conversation…</div>:<><div className="thread-messages">{messages.map(m=><div className={'thread-bubble '+(m.sender_role==='owner'?'owner-bubble':'visitor-bubble')} key={m.id}><span>{m.sender_role==='owner'?'OWNER':'VISITOR · ANONYMOUS'}</span><p>{m.body}</p><time>{new Date(m.created_at).toLocaleString()}</time></div>)}</div>
 <form className="thread-reply" onSubmit={send}><label htmlFor="reply-body">Your reply</label><textarea id="reply-body" rows={3} maxLength={500} value={body} onChange={e=>setBody(e.target.value)} placeholder="Write a respectful reply…"/><button className="primary" disabled={busy||!body.trim()}>{busy?'Sending…':'Send reply ↗'}</button></form>
 <button className="copy-prompt thread-copy" onClick={()=>void copyLink()}>Copy private conversation link ↗</button></>}
 {notice&&<p className="notice">{notice}</p>}<p className="fine-print">Never share this private link publicly. Anyone with the visitor link can access this conversation. You can stop replying or report concerning messages.</p></section>
 <footer><span>LEATI © 2026</span><span>Keep it kind. Keep it private.</span></footer></main>;
}
