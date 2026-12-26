import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, Bookmark, BriefcaseBusiness, Building2, ChevronDown, CircleUserRound, Code2, Cloud, Database, Headphones, Menu, Moon, Palette, Search, ShieldCheck, Sparkles, Sun, X } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from './firebase';
import { listNotifications, markNotificationRead, saveJob, saveNewsletter } from './data';
import { useAuth, useLoad, useToast } from './app-state';

export const categoryIcons = [Code2, Cloud, Sparkles, ShieldCheck, Database, Headphones, Palette, BriefcaseBusiness];
export function Logo({ light = false }) {
  return <Link to="/" className={`brand ${light ? 'brand-light' : ''}`} aria-label="TechNexa home"><span className="brand-symbol"><span /><span /><span /></span><span>tech<span className="brand-accent">nexa</span></span></Link>;
}
export function CompanyMark({ name = 'TechNexa', size = 'md', color }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0]).join('').toUpperCase() || 'TN';
  const palette = ['#e8edff', '#e7f7f5', '#fff3e6', '#f1eafe', '#e8f4ff', '#fce9ed'];
  const index = [...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % palette.length;
  return <div className={`company-mark company-mark-${size}`} style={{ background: color || palette[index] }}>{initials}</div>;
}
export function Loading({ label = 'Loading…' }) { return <div className="loading-state"><span className="spinner" />{label}</div>; }
export function Empty({ icon: Icon = Search, title, copy, action }) { return <div className="empty-state"><span className="empty-icon"><Icon size={22} /></span><h3>{title}</h3><p>{copy}</p>{action}</div>; }
export function SectionTitle({ eyebrow, title, copy, action }) { return <div className="section-title"><div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2>{copy && <p>{copy}</p>}</div>{action}</div>; }
export function Pill({ children, tone = 'neutral' }) { return <span className={`pill pill-${tone}`}>{children}</span>; }
export function StatCard({ label, value, note, icon: Icon, color = 'blue', link }) {
  const content = <><span className={`stat-icon stat-${color}`}><Icon size={19} /></span><div className="stat-label">{label}</div><div className="stat-value">{value}</div>{note && <div className="stat-note">{note}</div>}</>;
  return link ? <Link className="stat-card stat-link" to={link}>{content}</Link> : <div className="stat-card">{content}</div>;
}

export function JobCard({ job, savedInitial = false, compact = false }) {
  const { user } = useAuth();
  const toast = useToast();
  const [saved, setSaved] = useState(savedInitial);
  const [busy, setBusy] = useState(false);
  useEffect(() => setSaved(savedInitial), [savedInitial]);
  const toggle = async event => {
    event.preventDefault(); event.stopPropagation();
    if (!user) { toast('Sign in as a candidate to save this job.', 'error'); return; }
    if (user.role !== 'CANDIDATE') { toast('Job saving is available on candidate accounts.', 'error'); return; }
    setBusy(true);
    try { await saveJob(user.uid, job, saved); setSaved(!saved); toast(saved ? 'Removed from saved jobs.' : 'Job saved to your list.'); }
    catch (error) { toast(error.message, 'error'); }
    finally { setBusy(false); }
  };
  return <article className={`job-card ${compact ? 'job-card-compact' : ''}`}>
    <div className="job-card-top"><Link to={`/companies/${job.companySlug || ''}`} className="company-avatar-link" aria-label={`${job.companyName} company`}><CompanyMark name={job.companyName} /></Link><button onClick={toggle} className={`icon-button save-button ${saved ? 'is-saved' : ''}`} title={saved ? 'Remove saved job' : 'Save job'} disabled={busy}><Bookmark size={18} fill={saved ? 'currentColor' : 'none'} /></button></div>
    <div className="job-card-heading"><Link className="job-card-title" to={`/jobs/${job.slug || job.id}`}>{job.title}</Link><Link className="company-name" to={`/companies/${job.companySlug || ''}`}>{job.companyName}</Link></div>
    <div className="job-meta"><span><Building2 size={14} />{job.location}</span><span><BriefcaseBusiness size={14} />{job.experienceLevel || 'All levels'}</span></div>
    {!compact && <div className="skill-list">{(job.skills || []).slice(0, 3).map(skill => <Pill key={skill}>{skill}</Pill>)}</div>}
    <div className="job-card-foot"><span className="salary">{job.salaryMin || job.salaryMax ? `₹${((job.salaryMin || 0) / 100000).toLocaleString('en-IN', { maximumFractionDigits: 1 })}–${((job.salaryMax || job.salaryMin) / 100000).toLocaleString('en-IN', { maximumFractionDigits: 1 })} LPA` : 'Salary not listed'}</span><Link className="text-link" to={`/jobs/${job.slug || job.id}`}>View role <ArrowRight size={15} /></Link></div>
  </article>;
}

export function TopNav() {
  const { user, firebaseReady, demoMode, setDemoUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [dark, setDark] = useState(localStorage.getItem('technexa_theme') === 'dark');
  const notifications = useLoad(() => user ? listNotifications(user.uid) : Promise.resolve([]), `${user?.uid || 'anon'}:${notifOpen}`);
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; localStorage.setItem('technexa_theme', dark ? 'dark' : 'light'); }, [dark]);
  const unread = (notifications.data || []).filter(n => !n.readAt).length;
  const logout = async () => { if (demoMode) { setDemoUser(null); navigate('/'); toast('You’re signed out of the local preview.'); return; } try { await signOut(auth); navigate('/'); toast('You’re signed out.'); } catch (error) { toast(error.message, 'error'); } };
  const gotoDashboard = user?.role === 'ADMIN' ? '/dashboard/admin' : user?.role === 'RECRUITER' ? '/dashboard/recruiter' : '/dashboard';
  return <header className="site-header"><div className="nav-shell"><Logo />
    <nav className={`main-nav ${menu ? 'nav-open' : ''}`}>
      <NavLink to="/jobs" onClick={() => setMenu(false)}>Find jobs</NavLink><NavLink to="/categories" onClick={() => setMenu(false)}>Categories</NavLink><NavLink to="/companies" onClick={() => setMenu(false)}>Companies</NavLink><NavLink to="/about" onClick={() => setMenu(false)}>Career resources</NavLink>
      <div className="mobile-nav-auth">{user ? <NavLink to={gotoDashboard} onClick={() => setMenu(false)}>My dashboard</NavLink> : <><NavLink to="/login" onClick={() => setMenu(false)}>Log in</NavLink><NavLink className="button button-primary" to="/register" onClick={() => setMenu(false)}>Create account</NavLink></>}</div>
    </nav>
    <div className="nav-actions"><button className="icon-button theme-toggle" onClick={() => setDark(!dark)} title={`Use ${dark ? 'light' : 'dark'} theme`}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
      {user && <div className="nav-popover-wrap"><button className="icon-button notification-trigger" onClick={() => setNotifOpen(!notifOpen)} title="Notifications"><Bell size={18} />{unread > 0 && <span className="notification-dot">{unread > 9 ? '9+' : unread}</span>}</button>
        {notifOpen && <div className="notification-popover"><div className="popover-heading"><strong>Notifications</strong><Link to="/dashboard/notifications" onClick={() => setNotifOpen(false)}>View all</Link></div>{notifications.loading ? <p className="popover-empty">Loading…</p> : !notifications.data?.length ? <p className="popover-empty">You’re all caught up.</p> : notifications.data.slice(0, 4).map(note => <button className={`notification-item ${note.readAt ? '' : 'notification-unread'}`} key={note.id} onClick={async () => { if (!note.readAt) await markNotificationRead(note); setNotifOpen(false); navigate(note.href || '/dashboard/notifications'); }}><span className="notification-bullet" /><span><b>{note.title}</b><small>{note.body}</small></span></button>)}</div>}
      </div>}
      {user ? <div className="user-menu"><Link to={gotoDashboard} className="user-menu-button"><span className="mini-avatar">{(user.name || user.email || 'T').slice(0, 1).toUpperCase()}</span><span className="nav-user-name">{user.name?.split(' ')[0]}</span><ChevronDown size={14} /></Link><div className="user-menu-items"><Link to={gotoDashboard}>Dashboard</Link><button onClick={logout}>Sign out</button></div></div> : <><Link to="/login" className="nav-login">Log in</Link><Link to="/register" className="button button-primary nav-register">Get started</Link></>}
      {user?.role === 'RECRUITER' && <Link to="/dashboard/recruiter/post-job" className="button button-primary nav-post">Post a job <ArrowRight size={15} /></Link>}
      {!firebaseReady && <span className="config-indicator" title={demoMode ? 'Sample data only' : 'Firebase setup needed'}>{demoMode ? 'Demo' : 'Setup'}</span>}
    </div>
    <button className="mobile-menu-button icon-button" onClick={() => setMenu(!menu)} aria-label="Toggle menu">{menu ? <X size={21} /> : <Menu size={21} />}</button>
  </div></header>;
}

export function Footer() {
  const [email, setEmail] = useState(''); const [busy, setBusy] = useState(false); const toast = useToast();
  const subscribe = async e => { e.preventDefault(); if (!email.trim()) return; setBusy(true); try { await saveNewsletter(email); setEmail(''); toast('You’re on the TechNexa update list.'); } catch (error) { toast(error.message, 'error'); } finally { setBusy(false); } };
  return <footer className="site-footer"><div className="footer-main"><div className="footer-brand"><Logo light /><p>A more thoughtful way to find your next chapter in technology.</p><div className="footer-status"><span className="status-pulse" />Good work starts with the right people.</div></div><div className="footer-links"><div><b>Discover</b><Link to="/jobs">Find a job</Link><Link to="/categories">Explore categories</Link><Link to="/companies">Companies</Link></div><div><b>For employers</b><Link to="/register?role=RECRUITER">Create an account</Link><Link to="/dashboard/recruiter/post-job">Post a job</Link><Link to="/about">Hiring insights</Link></div><div><b>TechNexa</b><Link to="/about">About us</Link><Link to="/contact">Contact</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></div></div><form className="footer-newsletter" onSubmit={subscribe}><b>A little more signal.</b><p>Get the best new tech roles in your inbox.</p><div><input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Your email address" /><button disabled={busy} aria-label="Subscribe">{busy ? '…' : '→'}</button></div><small>One useful email now and then. Unsubscribe anytime.</small></form></div><div className="footer-bottom"><span>© {new Date().getFullYear()} TechNexa, Inc.</span><span>Built for people building what’s next <span className="footer-spark">✳</span></span></div></footer>;
}

export function SiteShell({ children, hideFooter = false }) { return <><TopNav /><main>{children}</main>{!hideFooter && <Footer />}</>; }
export function initials(name = 'TN') { return name.split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0]).join('').toUpperCase(); }
