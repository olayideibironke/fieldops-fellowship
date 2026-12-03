import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createClient } from '@supabase/supabase-js'
import { Activity, ArrowDownRight, ArrowRight, Bell, CalendarDays, CheckCircle2, ChevronDown, CircleHelp, CloudSun, CloudRain, Droplets, ExternalLink, Filter, LayoutDashboard, LogOut, MapPin, Menu, Plus, Search, ShieldCheck, Sparkles, Thermometer, UserRound, Wind, Wrench, X, AlertTriangle, LockKeyhole, ClipboardList } from 'lucide-react'
import { weatherRisk } from './weather'
import './styles.css'

const url = import.meta.env.VITE_SUPABASE_URL
const publicKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const configured = Boolean(url && publicKey && !String(url).includes('YOUR-PROJECT'))
const supabase = configured ? createClient(url, publicKey) : null
const today = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date())

const categoryIcons = { HVAC: '❄', Electrical: 'ϟ', Plumbing: '◉', Exterior: '↗', Safety: '!', General: '✧' }
function Logo() { return <div className="logo-mark"><span className="logo-symbol"><Wrench size={20} strokeWidth={2.5}/></span><span>field<span className="logo-light">ops</span><span className="logo-dot">.</span></span></div> }
function Note({ children, kind = '' }) { return <div className={'notice ' + kind}>{children}</div> }
function Button({ children, icon: Icon, className = '', ...props }) { return <button className={'button ' + className} {...props}>{Icon && <Icon size={17}/>} {children}</button> }

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function submit(e) {
    e.preventDefault(); setMessage(''); setBusy(true)
    try {
      if (!supabase) { setMessage('Supabase is not configured yet. See README.md.'); return }
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: name.slice(0,100) } } })
        if (error) throw error
        if (!data.session) setMessage('Check your email for the confirmation link, then sign in.')
        else onAuth(data.session)
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        onAuth(data.session)
      }
    } catch (error) { setMessage(error.message || 'Could not sign in') }
    finally { setBusy(false) }
  }
  return <main className="auth-layout">
    <section className="auth-story"><div className="story-content"><Logo/><div className="story-eyebrow"><span className="status-pulse"/> BUILT FOR THE WORK THAT MATTERS</div><h1>Every request.<br/>One clear path<br/><em>forward.</em></h1><p>A smarter, safer way to coordinate facility maintenance and stay ahead of what comes next.</p><div className="story-bottom"><span className="mini-line"/> FIELD OPERATIONS PLATFORM <span>2026</span></div></div><div className="story-geometry"/></section>
    <section className="auth-panel"><div className="auth-top">SECURE TEAM ACCESS <LockKeyhole size={16}/></div><div className="auth-card"><span className="small-tag">YOUR OPERATIONS DESK</span><h2>{mode === 'signin' ? 'Welcome back.' : 'Create your account.'}</h2><p>{mode === 'signin' ? 'Sign in to manage requests, schedules and the work ahead.' : 'Get started with a secure FieldOps workspace.'}</p>{!configured && <Note kind="warn">Project setup is pending. Add Supabase environment variables before signing in.</Note>}<form onSubmit={submit}>{mode === 'signup' && <label>Full name<input required maxLength={100} placeholder="Your name" value={name} onChange={e=>setName(e.target.value)}/></label>}<label>Email address<input required type="email" placeholder="you@company.com" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input required minLength={8} type="password" placeholder="At least 8 characters" value={password} onChange={e=>setPassword(e.target.value)}/></label>{message && <Note kind="warn">{message}</Note>}<Button type="submit" disabled={busy || !configured} className="primary full">{busy ? 'One moment…' : mode === 'signin' ? 'Sign in to FieldOps' : 'Create account'}<ArrowRight size={18}/></Button></form><p className="auth-switch">{mode === 'signin' ? 'New to FieldOps?' : 'Already have an account?'} <button onClick={()=>{setMode(mode==='signin'?'signup':'signin');setMessage('')}}>{mode === 'signin'?'Create an account':'Sign in instead'}</button></p></div><div className="auth-foot"><ShieldCheck size={15}/> Protected by database-enforced permissions · Fellowship demo</div></section>
  </main>
}

function Stats({ requests }) {
  const count = (s) => requests.filter(r=>r.status === s).length
  const cards = [
    { label:'Total requests', value:requests.length, note:'All visible records', icon:ClipboardList, tone:'cream'},
    { label:'Open tickets', value:count('Open'), note:'Awaiting attention', icon:Bell, tone:'orange'},
    { label:'In progress', value:count('In progress'), note:'Work underway', icon:Activity, tone:'blue'},
    { label:'Resolved', value:count('Resolved'), note:'Completed requests', icon:CheckCircle2, tone:'green'}
  ]
  return <div className="stats-grid">{cards.map(s=><div key={s.label} className={'stat-card '+s.tone}><div className="stat-top"><span>{s.label}</span><s.icon size={19}/></div><strong>{s.value.toString().padStart(2,'0')}</strong><small>{s.note}</small></div>)}</div>
}
function WeatherPanel({ session }) {
  const [city, setCity] = useState('Baltimore')
  const [query, setQuery] = useState('Baltimore')
  const [weather, setWeather] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function lookup(e) {
    if(e) e.preventDefault()
    setBusy(true); setError('');setWeather(null)
    try {
      const response = await fetch('/api/weather?city='+encodeURIComponent(city.trim()),{ headers:{Authorization:'Bearer '+session.access_token} })
      const result = await response.json()
      if(!response.ok) throw Error(result.error || 'Weather unavailable')
      setWeather(result);setQuery(result.city)
    } catch(err){setError(err.message)}finally{setBusy(false)}
  }
  useEffect(()=>{lookup()},[session.access_token])
  const risk = weather ? weatherRisk(weather) : null
  return <div className="weather-panel"><div className="section-intro"><div><span className="eyebrow">LIVE OPERATIONS INTELLIGENCE</span><h3>Weather outlook</h3></div><CloudSun size={24}/></div><p className="weather-desc">Conditions that could affect outdoor maintenance work.</p><form className="weather-search" onSubmit={lookup}><MapPin size={17}/><input aria-label="Weather city" value={city} onChange={e=>setCity(e.target.value)} maxLength={80}/><button type="submit" disabled={busy} aria-label="Look up weather"><ArrowRight size={17}/></button></form>{busy ? <div className="weather-empty">Checking live conditions…</div> : error ? <div className="weather-empty"><AlertTriangle size={17}/> {error}</div> : weather ? <><div className="weather-main"><div><span className="weather-city">{query}</span><div className="temp">{weather.temp}°<span>F</span></div><span className="weather-detail">{weather.description}</span></div><CloudSun size={66} strokeWidth={1.2}/></div><div className="weather-metrics"><span><Wind size={15}/> {weather.windSpeed} mph</span><span><Droplets size={15}/> {weather.humidity}%</span></div><div className={'risk-pill risk-'+risk?.toLowerCase()}><span className="risk-dot"/>{risk} outdoor weather risk</div><p className="weather-provider">Live data from OpenWeather · {new Date(weather.observedAt).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</p></> : null}</div>
}
const blank = { title:'',description:'',city:'Baltimore',category:'General',priority:'Normal' }
function NewRequest({ close, created, user }) {
  const [draft,setDraft] = useState(blank)
  const [saving,setSaving] = useState(false)
  const [error,setError] = useState('')
  async function submit(e) {
    e.preventDefault();setSaving(true);setError('')
    try {
      const {error} = await supabase.from('requests').insert({ ...draft, owner_id:user.id, status:'Open' })
      if(error) throw error
      created();close()
    }catch(err){setError(err.message)} finally{setSaving(false)}
  }
  const field=(label,key,opts)=> <label>{label}{opts ? <select value={draft[key]} onChange={e=>setDraft({...draft,[key]:e.target.value})}>{opts.map(v=><option key={v}>{v}</option>)}</select> : <input required value={draft[key]} minLength={key==='title'?5:2} maxLength={key==='title'?120:80} onChange={e=>setDraft({...draft,[key]:e.target.value})}/>}</label>
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className="modal" role="dialog" aria-modal="true" aria-label="New maintenance request"><div className="modal-head"><div><span className="eyebrow">NEW WORK ORDER</span><h2>Create a request</h2></div><button className="icon-button" aria-label="Close" onClick={close}><X size={20}/></button></div><form onSubmit={submit}><div className="form-grid">{field('Request title','title')}{field('City','city')}{field('Category','category',['General','HVAC','Electrical','Plumbing','Exterior','Safety'])}{field('Priority','priority',['Low','Normal','High','Urgent'])}</div><label>What needs attention?<textarea required minLength={10} maxLength={2000} rows={4} value={draft.description} placeholder="Describe the issue and what needs to be done…" onChange={e=>setDraft({...draft,description:e.target.value})}/></label>{error && <Note kind="warn">{error}</Note>}<div className="modal-actions"><Button type="button" onClick={close}>Cancel</Button><Button disabled={saving} type="submit" className="primary">{saving?'Creating…':'Create request'}<ArrowRight size={16}/></Button></div></form></div></div>
}
function RequestsTable({ requests, admin, reload }) {
  const [filter,setFilter] = useState('All')
  const [search,setSearch] = useState('')
  const [saving,setSaving] = useState('')
  const [error,setError] = useState('')
  const visible = useMemo(()=>requests.filter(r=>(filter==='All'||r.status===filter)&&`${r.title} ${r.city} ${r.category}`.toLowerCase().includes(search.toLowerCase())),[requests,filter,search])
  async function changeStatus(r,status) {
    setSaving(r.id);setError('')
    const {error} = await supabase.from('requests').update({status}).eq('id',r.id)
    if(error)setError(error.message);else await reload()
    setSaving('')
  }
  return <section className="requests-panel"><div className="requests-head"><div><span className="eyebrow">WORK ORDER PIPELINE</span><h2>Maintenance requests</h2><p>Track issues from first report to resolution.</p></div><div className="table-controls"><div className="searchbox"><Search size={16}/><input placeholder="Search requests" aria-label="Search requests" value={search} onChange={e=>setSearch(e.target.value)}/></div><select className="filter-select" aria-label="Filter requests" value={filter} onChange={e=>setFilter(e.target.value)}>{['All','Open','In progress','Resolved'].map(v=><option key={v}>{v}</option>)}</select></div></div>{error&&<Note kind="warn">{error}</Note>}<div className="table-wrap"><table><thead><tr><th>REQUEST</th><th>CATEGORY</th><th>PRIORITY</th><th>STATUS</th><th>SUBMITTED</th>{admin&&<th>MANAGE</th>}</tr></thead><tbody>{visible.length ? visible.map(r=><tr key={r.id}><td><div className="request-title"><span className="request-symbol">{categoryIcons[r.category]}</span><div><strong>{r.title}</strong><small>{r.city} · #{r.id.slice(0,8)}</small></div></div></td><td>{r.category}</td><td><span className={'priority priority-'+r.priority.toLowerCase()}><span/> {r.priority}</span></td><td><span className={'status-tag status-'+r.status.toLowerCase().replace(' ','-')}>{r.status}</span></td><td className="date-cell">{new Date(r.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</td>{admin&&<td><select aria-label={'Update status for '+r.title} value={r.status} disabled={saving===r.id} onChange={e=>changeStatus(r,e.target.value)}>{['Open','In progress','Resolved'].map(v=><option key={v}>{v}</option>)}</select></td>}</tr>) : <tr><td colSpan={admin?6:5}><div className="table-empty"><ClipboardList size={28}/><strong>No requests to display</strong><span>Create a request or adjust your filters.</span></div></td></tr>}</tbody></table></div><div className="table-footer"><span>Showing {visible.length} of {requests.length} requests</span><span>Access is enforced by the database <ShieldCheck size={15}/></span></div></section>
}
function Dashboard({ session, onSignOut }) {
  const [profile,setProfile] = useState(null)
  const [requests,setRequests] = useState([])
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState('')
  const [modal,setModal] = useState(false)
  const [nav,setNav] = useState('Overview')
  const [menu,setMenu] = useState(false)
  const [signingOut,setSigningOut] = useState(false)
  const admin = profile?.role === 'admin'
  async function reload() {
    setError('')
    const { data,error } = await supabase.from('requests').select('id,owner_id,title,description,city,category,priority,status,created_at,updated_at').order('created_at',{ascending:false})
    if(error) setError(error.message)
    else setRequests(data||[])
  }
  useEffect(()=>{
    let mounted=true
    async function boot(){
      const {data,error}=await supabase.from('profiles').select('id,display_name,role').eq('id',session.user.id).single()
      if(mounted){ if(error)setError(error.message); else setProfile(data) }
      await reload()
      if(mounted)setLoading(false)
    }
    boot()
    return ()=>{mounted=false}
  },[session.user.id])
  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    try {
      // Sign out this browser first, even if its remote refresh token is stale.
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      // Local sign-out clears browser credentials even when token revocation fails.
      onSignOut()
      if (error) console.warn('Remote token revocation failed after local sign-out:', error.message)
    } catch (err) {
      setError(err?.message || 'Sign out failed. Please try again.')
      setSigningOut(false)
    }
  }
  const firstName=(profile?.display_name||session.user.email?.split('@')[0]||'there').split(' ')[0]
  return <div className="app-shell"><aside className={'sidebar '+(menu?'sidebar-open':'')}><div className="sidebar-logo"><Logo/><button className="mobile-close" onClick={()=>setMenu(false)} aria-label="Close navigation"><X size={20}/></button></div><div className="workspace-tag"><span className="workspace-icon"><Wrench size={15}/></span><div><strong>FieldOps workspace</strong><small>FELLOWSHIP DEMO</small></div><ChevronDown size={15}/></div><div className="nav-label">WORKSPACE</div><nav>{[{name:'Overview',icon:LayoutDashboard},{name:'Requests',icon:ClipboardList}].map(item=><button key={item.name} onClick={()=>{setNav(item.name);setMenu(false);if(item.name==='Requests')document.getElementById('requests')?.scrollIntoView({behavior:'smooth'})}} className={nav===item.name?'active':''}><item.icon size={19}/>{item.name}{item.name==='Requests'&&<small>{requests.length}</small>}</button>)}</nav><div className="nav-label second">TOOLS</div><div className="sidebar-info"><ShieldCheck size={20}/><strong>Secure by design</strong><p>Every request is protected by database-level access rules.</p></div><div className="sidebar-bottom"><div className="avatar">{firstName.slice(0,1).toUpperCase()}</div><div className="profile-mini"><strong>{profile?.display_name||'Team member'}</strong><small>{admin?'Workspace admin':'Team member'}</small></div><button type="button" className="signout" onClick={handleSignOut} disabled={signingOut} aria-label={signingOut?"Signing out":"Sign out"} title={signingOut?"Signing out":"Sign out"}><LogOut size={18}/></button></div></aside>
    <main className="main-area"><header className="topbar"><button className="mobile-menu" aria-label="Open menu" onClick={()=>setMenu(true)}><Menu size={22}/></button><span className="breadcrumb">Workspace <span>/</span> {nav}</span><div className="topbar-right"><span className="live-badge"><i/> ALL SYSTEMS READY</span><div className="top-avatar">{firstName.slice(0,1).toUpperCase()}</div></div></header><div className="content"><div className="heading-row"><div><span className="eyebrow"><span className="sunny-dot"/> {today.toUpperCase()}</span><h1>Good to see you, <em>{firstName}.</em></h1><p>{admin?'You have an overview of all maintenance requests across your workspace.':'Here is what is happening with your maintenance requests.'}</p></div><Button icon={Plus} className="primary new-button" onClick={()=>setModal(true)}>New request</Button></div><div className="role-message"><ShieldCheck size={18}/><span><strong>{admin?'Administrator view':'Private user view'}</strong> — {admin?'You can review and update every request.':'You can only view requests you created.'} This is enforced by Supabase RLS.</span></div>{error&&<Note kind="warn">{error}</Note>}{loading?<div className="loading">Loading your workspace…</div>:<><Stats requests={requests}/><div className="work-grid"><div className="hero-panel"><div className="hero-inner"><span className="eyebrow">A CLEARER WAY TO OPERATE</span><h2>Small issues shouldn't<br/>become <em>big problems.</em></h2><p>Log maintenance issues, set priorities, and keep every action moving toward resolution.</p><Button icon={Plus} onClick={()=>setModal(true)}>Submit a request <ArrowRight size={16}/></Button></div><div className="hero-art"><div className="orbit orbit-1"/><div className="orbit orbit-2"/><div className="orbit-center"><Wrench size={42}/></div><div className="orbit-check"><CheckCircle2 size={23}/></div></div></div><WeatherPanel session={session}/></div><div id="requests"><RequestsTable requests={requests} admin={admin} reload={reload}/></div></> }<footer className="app-footer"><span>© 2026 FieldOps · Fellowship showcase</span><span>Built with privacy at the foundation <ShieldCheck size={14}/></span></footer></div></main>{modal&&<NewRequest user={session.user} close={()=>setModal(false)} created={reload}/>}</div>
}
function App() {
  const [session,setSession] = useState(null)
  const [starting,setStarting] = useState(true)
  useEffect(()=>{
    if(!supabase){setStarting(false);return}
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setStarting(false)})
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{setSession(next)})
    return ()=>subscription.unsubscribe()
  },[])
  if(starting)return <div className="loading-screen"><Logo/><span>Opening your workspace…</span></div>
  return session?<Dashboard session={session} onSignOut={()=>setSession(null)}/>:<AuthScreen onAuth={setSession}/>
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>)
