'use client';
import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function PromptPage() {
 const params=useParams<{id:string}>(); const router=useRouter(); const id=String(params.id??'');
 const [question,setQuestion]=useState(''); const [username,setUsername]=useState(''); const [body,setBody]=useState('');
 const [status,setStatus]=useState<'loading'|'ready'|'missing'>('loading'); const [busy,setBusy]=useState(false); const [notice,setNotice]=useState('');
 useEffect(()=>{let alive=true; async function load(){const client=supabase;if(!client||!id){setStatus('missing');return;}
  const {data:p}=await client.from('prompts').select('question,owner_id').eq('id',id).maybeSingle();if(!alive)return;if(!p){setStatus('missing');return;}
  const {data:profile}=await client.from('profiles').select('username').eq('id',p.owner_id).maybeSingle();if(!alive)return;if(!profile){setStatus('missing');return;}
  setQuestion(p.question);setUsername(profile.username);setStatus('ready');}
  void load();return()=>{alive=false;};},[id]);
 async function send(e:FormEvent){e.preventDefault();const client=supabase;if(!client||busy)return;const clean=body.trim();if(!clean||clean.length>500)return;
  setBusy(true);setNotice('');const {data,error}=await client.rpc('create_anon_conversation',{p_prompt_id:id,p_body:clean});setBusy(false);
  if(error||!data?.[0]?.thread_id||!data?.[0]?.access_token){setNotice('Could not send your message. Please try again.');return;}
  const thread=String(data[0].thread_id);const token=String(data[0].access_token);router.push('/c/'+thread+'#token='+token);
 }
 return <main className="shell send-shell"><header className="topbar"><Link className="wordmark" href="/">LEATI<span>•</span></Link><span className="top-note">A question, without a name.</span></header>
 <section className="send-card"><div className="eyebrow"><span className="pulse"/> ANONYMOUS PROMPT</div>
 {status==='loading'&&<><h1>Just a second…</h1><p className="muted">Loading this question.</p></>}
 {status==='missing'&&<><h1>This link<br/><em>isn’t here.</em></h1><p className="lead">This prompt may have been removed.</p><Link className="primary inline-primary" href="/">Go to LEATI ↗</Link></>}
 {status==='ready'&&<><div className="recipient">A question from <strong>@{username}</strong></div><h1 className="prompt-question">{question}</h1><p className="lead">Send an anonymous message. If they reply, you can continue the conversation through a private link.</p>
 <form className="stack" onSubmit={send}><label>Your message<textarea value={body} onChange={e=>setBody(e.target.value)} maxLength={500} required rows={6} placeholder="Write a thoughtful message…"/></label><div className="char-count">{body.length}/500</div><button className="primary" disabled={busy||!body.trim()}>{busy?'Sending…':'Send anonymously'} <span>↗</span></button></form>
 {notice&&<p className="notice">{notice}</p>}<p className="fine-print">Keep it respectful. Don’t send threats, insults, or private information. You can leave a conversation at any time.</p></>}
 </section><footer><span>LEATI © 2026</span><span>Anonymous doesn’t mean consequence-free.</span></footer></main>;
}
