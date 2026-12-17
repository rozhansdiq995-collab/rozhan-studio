import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Upload, FileText, Download, Save, LogIn, LogOut, Plus, Trash2, Search, ArrowLeftRight, WandSparkles, ShieldCheck, Menu, X, Clock3 } from 'lucide-react';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

function parseSubs(raw) {
  const normalized = raw.replace(/^\\uFEFF/, '').replace(/\\r/g, '').trim();
  const blocks = normalized.split(/\\n\\s*\\n/);
  return blocks.map((b, i) => {
    const lines = b.split('\\n').filter(Boolean);
    const ti = lines.findIndex(x => x.includes('-->'));
    if (ti < 0) return null;
    return { id: crypto.randomUUID(), number: lines.slice(0,ti).find(x=>/^\\d+$/.test(x.trim())) || String(i+1),
      time: lines[ti].trim(), text: lines.slice(ti+1).join('\\n') };
  }).filter(Boolean);
}
function serialize(blocks) { return blocks.map((b,i)=>`${b.number || i+1}\\n${b.time}\\n${b.text}`).join('\\n\\n') + (blocks.length?'\\n':''); }
function App() {
  const [session,setSession]=useState(null), [email,setEmail]=useState(''), [password,setPassword]=useState('');
  const [authMode,setAuthMode]=useState('in'), [message,setMessage]=useState('');
  const [blocks,setBlocks]=useState([]), [filename,setFilename]=useState('Untitled.srt'), [active,setActive]=useState(0);
  const [tab,setTab]=useState('edit'), [search,setSearch]=useState(''), [savedId,setSavedId]=useState(null), [projects,setProjects]=useState([]);
  const [compareText,setCompareText]=useState(''), [busy,setBusy]=useState(false), [mobileMenu,setMobileMenu]=useState(false);
  const [replacement,setReplacement]=useState(''), [replaceWith,setReplaceWith]=useState('');
  const ready=!!supabase;
  useEffect(()=>{ if(!supabase) return; supabase.auth.getSession().then(({data})=>setSession(data.session)); const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s)); return ()=>subscription.unsubscribe(); },[]);
  useEffect(()=>{ if(session) loadProjects(); else {setProjects([]);setSavedId(null);} },[session]);
  async function loadProjects(){const {data,error}=await supabase.from('projects').select('id,name,updated_at').order('updated_at',{ascending:false}); if(error)setMessage(error.message); else setProjects(data||[]);}
  async function auth(e){e.preventDefault();setBusy(true);setMessage('');let r=authMode==='in'?await supabase.auth.signInWithPassword({email,password}):await supabase.auth.signUp({email,password});setBusy(false);setMessage(r.error?.message || (authMode==='in'?'چوونەژوورەوە سەرکەوتوو بوو':'ئەگەر پشتڕاستکردنەوەی ئیمەیڵ داواکرا، ئیمەیڵەکەت بپشکنە.'));}
  async function signOut(){await supabase.auth.signOut();setBlocks([]);}
  async function openFile(e){const f=e.target.files?.[0];if(!f)return; const t=await f.text();setBlocks(parseSubs(t));setFilename(f.name);setSavedId(null);setActive(0);setTab('edit');setMessage(`${parseSubs(t).length} بلۆک خوێندرایەوە.`);e.target.value='';}
  function updateBlock(id,field,value){setBlocks(old=>old.map(b=>b.id===id?{...b,[field]:value}:b));}
  function exportFile(){const blob=new Blob([serialize(blocks)],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename.replace(/\\.(srt|vtt)$/i,'')+'.srt';a.click();URL.revokeObjectURL(a.href);}
  async function saveProject(){if(!session){setMessage('بۆ پاشەکەوتکردن دەبێت بچیتە ژوورەوە.');return;}setBusy(true);const payload={user_id:session.user.id,name:filename,content:serialize(blocks),updated_at:new Date().toISOString()};let r=savedId?await supabase.from('projects').update(payload).eq('id',savedId).select().single():await supabase.from('projects').insert(payload).select().single();setBusy(false);if(r.error)setMessage(r.error.message);else{setSavedId(r.data.id);setMessage('پڕۆژەکەت بە سەرکەوتوویی پاشەکەوت کرا.');loadProjects();}}
  async function loadProject(id){const {data,error}=await supabase.from('projects').select('*').eq('id',id).single();if(error){setMessage(error.message);return;}setBlocks(parseSubs(data.content));setFilename(data.name);setSavedId(id);setActive(0);setTab('edit');}
  async function deleteProject(id){if(!confirm('ئایا دڵنیایت لە سڕینەوەی ئەم پڕۆژەیە؟'))return;const {error}=await supabase.from('projects').delete().eq('id',id);if(error)setMessage(error.message);else{if(savedId===id)setSavedId(null);loadProjects();}}
  async function uploadOriginal(file){if(!session||!file)return;const path=`${session.user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;const {error}=await supabase.storage.from('subtitle-files').upload(path,file,{upsert:false});setMessage(error?error.message:'فایلی سەرچاوەش بە شێوەی تایبەتی پاشەکەوت کرا.');}
  function replaceAll(){if(!replacement)return;setBlocks(old=>old.map(b=>({...b,text:b.text.split(replacement).join(replaceWith)})));setMessage('گۆڕینی ناوەکان تەواو بوو.');}
  function cleanup(){setBlocks(old=>old.map(b=>({...b,text:b.text.replace(/[–—]/g,'-').replace(/[ \\t]+$/gm,'').replace(/\\n{3,}/g,'\\n\\n')})));setMessage('پاککردنەوە تەواو بوو.');}
  const filtered=useMemo(()=>blocks.filter(b=>!search||b.text.toLowerCase().includes(search.toLowerCase())||b.number.includes(search)),[blocks,search]);
  const diff=useMemo(()=>{if(!compareText.trim())return [];const other=parseSubs(compareText);return blocks.map((b,i)=>({n:i+1,a:b.text,b:other[i]?.text??'—',same:b.text===(other[i]?.text??'')})).filter(x=>!x.same);},[blocks,compareText]);
  const current=blocks.find(b=>b.id===active)||blocks[0];
  if(!ready)return <main className="setup"><div className="brand">Rozhan <span>Studio</span></div><div className="panel"><ShieldCheck size={34}/><h2>یەکەم جار Supabase پەیوەست بکە</h2><p>بۆ هەژمار و هاوکاتکردنی پڕۆژەکان، پێویستە پڕۆژەیەکی Supabase دروست بکەیت و دوو کلیلەکە لە فایلێکی <code>.env</code> دابنێیت.</p><ol><li>لە <a href="https://supabase.com" target="_blank">supabase.com</a> پڕۆژەیەکی نوێ دروست بکە.</li><li>ناونیشانی Project URL و anon key وەربگرە.</li><li>فایلی <code>.env.example</code> بکە بە <code>.env</code> و بەهاکان دابنێ.</li><li>کۆدی <code>supabase.sql</code> لە SQL Editor جێبەجێ بکە.</li></ol><p className="muted">ئەم وەشانە بۆ هەژمار و هەڵگرتنی تایبەتی ئامادە کراوە؛ بەبێ ئەم پەیوەندییە پڕۆژەکان لە هەژماردا پاشەکەوت ناکرێن.</p></div></main>;
  return <div className="app">
    <header><button className="iconbtn mobileOnly" onClick={()=>setMobileMenu(!mobileMenu)}><Menu/></button><div className="brand">Rozhan <span>Studio</span></div><div className="headerRight">{session?<><span className="email">{session.user.email}</span><button className="ghost" onClick={signOut}><LogOut size={16}/> دەرچوون</button></>:<span className="muted">Subtitle workspace</span>}</div></header>
    <div className="layout">
      <aside className={mobileMenu?'show':''}><div className="sideTitle">کارەکان</div><button className={tab==='edit'?'selected':''} onClick={()=>{setTab('edit');setMobileMenu(false)}}><FileText/> دەستکاریکردنی SRT</button><button className={tab==='compare'?'selected':''} onClick={()=>{setTab('compare');setMobileMenu(false)}}><ArrowLeftRight/> بەراوردکردنی فایل</button><button className={tab==='tools'?'selected':''} onClick={()=>{setTab('tools');setMobileMenu(false)}}><WandSparkles/> ئامرازەکان</button><div className="sideTitle">پڕۆژە پاشەکەوتکراوەکان</div>{projects.map(p=><div className="project" key={p.id}><button onClick={()=>loadProject(p.id)}>{p.name}</button><button className="tiny danger" onClick={()=>deleteProject(p.id)}><Trash2 size={14}/></button></div>)}{!projects.length&&<p className="muted small">هێشتا پڕۆژەیەک پاشەکەوت نەکراوە.</p>}</aside>
      <main>
        <section className="welcome panel"><div><div className="eyebrow">YOUR PRIVATE WORKSPACE</div><h1>سڵاو، بەخێربێیت بۆ Rozhan Studio</h1><p>شوێنی تایبەتی بۆ ڕێکخستن و دەستکاریکردنی فایلەکانی ژێرنووس.</p></div><ShieldCheck className="shield"/></section>
        <section className="toolbar"><label className="primary"><Upload size={17}/> بارکردنی SRT / VTT<input type="file" accept=".srt,.vtt,text/plain" onChange={openFile}/></label><button onClick={()=>{setBlocks([]);setFilename('Untitled.srt');setSavedId(null)}}><Plus size={17}/> پڕۆژەی نوێ</button><button onClick={saveProject} disabled={!blocks.length||busy}><Save size={17}/> پاشەکەوت</button><button onClick={exportFile} disabled={!blocks.length}><Download size={17}/> دەرکردن</button></section>
        {message&&<div className="notice">{message}<button onClick={()=>setMessage('')}>×</button></div>}
        {!session&&<section className="panel auth"><h2>{authMode==='in'?'چوونەژوورەوە':'دروستکردنی هەژمار'}</h2><form onSubmit={auth}><input type="email" placeholder="ئیمەیڵ" value={email} onChange={e=>setEmail(e.target.value)} required/><input type="password" minLength="6" placeholder="وشەی نهێنی (لانیکەم ٦ پیت)" value={password} onChange={e=>setPassword(e.target.value)} required/><button className="primary" disabled={busy}><LogIn size={16}/>{authMode==='in'?'چوونەژوورەوە':'دروستکردنی هەژمار'}</button></form><button className="link" onClick={()=>setAuthMode(authMode==='in'?'up':'in')}>{authMode==='in'?'هەژمارت نییە؟ هەژمار دروست بکە':'هەژمارت هەیە؟ بچۆ ژوورەوە'}</button></section>}
        {tab==='edit'&&<><div className="sectionHead"><div><h2>{filename}</h2><p>{blocks.length} بلۆک</p></div><div className="search"><Search size={16}/><input placeholder="گەڕان لە دەق..." value={search} onChange={e=>setSearch(e.target.value)}/></div></div><div className="editorGrid"><div className="blockList">{filtered.map(b=><button key={b.id} className={current?.id===b.id?'block active':'block'} onClick={()=>setActive(b.id)}><b>بلۆک {b.number}</b><small>{b.time}</small><span>{b.text.slice(0,90)||'بەتاڵ'}</span></button>)}</div><div className="panel editor">{current?<><div className="field"><label>ژمارەی بلۆک</label><input value={current.number} onChange={e=>updateBlock(current.id,'number',e.target.value)}/></div><div className="field"><label>کات</label><input dir="ltr" value={current.time} onChange={e=>updateBlock(current.id,'time',e.target.value)}/></div><div className="field"><label>دەقی ژێرنووس</label><textarea rows="8" value={current.text} onChange={e=>updateBlock(current.id,'text',e.target.value)}/></div><div className="row"><button onClick={()=>setBlocks(old=>old.filter(b=>b.id!==current.id))} className="danger"><Trash2 size={15}/> سڕینەوەی بلۆک</button><button onClick={()=>{const b={id:crypto.randomUUID(),number:String(blocks.length+1),time:'00:00:00,000 --> 00:00:02,000',text:''};setBlocks(old=>[...old,b]);setActive(b.id)}}><Plus size={15}/> بلۆکی نوێ</button></div></>:<div className="empty"><FileText size={40}/><h3>فایلێک هەڵبژێرە یان باریکە</h3><p>فایلەکەت لێرە دەستکاری بکە.</p></div>}</div></div></>}
        {tab==='tools'&&<div className="panel tools"><h2>ئامرازەکانی دەستکاری</h2><div className="toolCard"><h3>گۆڕینی ناو</h3><div className="row"><input placeholder="ناوی کۆن" value={replacement} onChange={e=>setReplacement(e.target.value)}/><input placeholder="ناوی نوێ" value={replaceWith} onChange={e=>setReplaceWith(e.target.value)}/><button onClick={replaceAll}>جێبەجێکردن</button></div></div><div className="toolCard"><h3>پاککردنەوەی هێما و بۆشایی</h3><p>ڕێکخستنی داش و بۆشاییە زیادەکان.</p><button onClick={cleanup}>پاککردنەوە</button></div><div className="toolCard"><h3>پشکنینی کات</h3><p>{blocks.filter(b=>!/^[0-9]{2}:[0-9]{2}:[0-9]{2}[,.][0-9]{3} --> [0-9]{2}:[0-9]{2}:[0-9]{2}[,.][0-9]{3}$/.test(b.time)).length} بلۆک کاتی نادروستیان هەیە یان پێویستیان بە پشکنینە.</p></div></div>}
        {tab==='compare'&&<div className="panel tools"><h2>بەراوردکردنی دوو فایل</h2><p>دەقی فایلی دووەم لێرە دابنێ؛ جیاوازییەکان دەردەکەون.</p><textarea rows="10" placeholder="فایلی دووەم paste بکە..." value={compareText} onChange={e=>setCompareText(e.target.value)}/><div className="diffList">{diff.map(d=><div className="diff" key={d.n}><b>بلۆک {d.n}</b><p className="old">{d.a}</p><p className="new">{d.b}</p></div>)}</div><p className="muted">{diff.length} جیاوازی دۆزرایەوە.</p></div>}
        <footer><Clock3 size={14}/> Rozhan Studio · Mobile-first · Your account workspace</footer>
      </main>
    </div>
  </div>
}
export default App;
