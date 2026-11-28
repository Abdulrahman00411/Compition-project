// Server-rendered React views shared by both portal versions.
// React escapes every {value}; the only difference in escaping is in each app's SearchResult.jsx.
// The testing tool reads the id / data-* attributes and marker texts below, so keep them stable.
import { renderToStaticMarkup } from 'react-dom/server';

const input = 'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100';
const button = 'inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200';
const card = 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm';

const initials = (name) => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();

function Avatar({ name, large }) {
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700 ${large ? 'h-16 w-16 text-xl' : 'h-9 w-9 text-sm'}`}>
      {initials(name)}
    </span>
  );
}

function RoleBadge({ role }) {
  const colour = role === 'admin' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800';
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${colour}`}>{role}</span>;
}

function NavLink({ href, path, children }) {
  const active = path === href;
  return (
    <a href={href} aria-current={active ? 'page' : undefined}
      className={`rounded-lg px-3 py-2 text-sm font-medium ${active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
      {children}
    </a>
  );
}

function Layout({ title, subtitle, variant, user, path, narrow, children }) {
  const vulnerable = variant === 'vulnerable';
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`${title} | Acme Employee Portal`}</title>
        <link rel="stylesheet" href="/static/portal.css" />
      </head>
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <div className={`px-4 py-1.5 text-center text-xs font-semibold tracking-wide text-white ${vulnerable ? 'bg-red-600' : 'bg-emerald-600'}`}>
          {vulnerable ? 'INTENTIONALLY VULNERABLE VERSION - local lab only' : 'FIXED VERSION'}
        </div>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <a href="/" className="flex items-center gap-2.5 font-bold">
              <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">A</span>
              Acme Employee Portal
            </a>
            <nav aria-label="Main" className="flex flex-wrap gap-1">
              {user ? (
                <>
                  <NavLink href="/dashboard" path={path}>Dashboard</NavLink>
                  <NavLink href={`/profile/${user.id}`} path={path}>My profile</NavLink>
                  <NavLink href="/search" path={path}>Search</NavLink>
                  {/* Hiding the link is convenience only; each server.jsx decides who gets in. */}
                  {user.role === 'admin' && <NavLink href="/admin" path={path}>Admin</NavLink>}
                </>
              ) : (
                <>
                  <NavLink href="/login" path={path}>Sign in</NavLink>
                  <NavLink href="/search" path={path}>Search</NavLink>
                </>
              )}
            </nav>
            {user && (
              <div className="ml-auto flex items-center gap-3">
                <Avatar name={user.username} />
                <div className="leading-tight">
                  <div className="text-sm font-semibold">{user.username}</div>
                  <RoleBadge role={user.role} />
                </div>
                <form method="post" action="/logout">
                  <button className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100">Log out</button>
                </form>
              </div>
            )}
          </div>
        </header>
        <main className={`mx-auto w-full flex-1 px-4 py-8 ${narrow ? 'max-w-md' : 'max-w-3xl'}`}>
          <div className={`mb-6 ${narrow ? 'text-center' : ''}`}>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
            {subtitle && <p className="mt-1 text-slate-600">{subtitle}</p>}
          </div>
          {children}
        </main>
        <footer className="px-4 py-4 text-center text-xs text-slate-500">Local competition lab. All people and data are fictional.</footer>
      </body>
    </html>
  );
}

export function render(res, status, View, props) {
  const page = { variant: res.app.locals.variant, user: res.req.session?.user, path: res.req.path };
  res.status(status).type('html').send('<!DOCTYPE html>' + renderToStaticMarkup(<View {...page} {...props} />));
}

export function LoginPage({ action, error, ...page }) {
  const quick = action === '/quick-login';
  const tab = (href, label) => (
    <a href={href} aria-current={action === href ? 'page' : undefined}
      className={`flex-1 rounded-lg py-2 text-center text-sm font-semibold ${action === href ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
      {label}
    </a>
  );
  return (
    <Layout {...page} narrow title={quick ? 'Quick login' : 'Welcome back'}
      subtitle={quick ? 'Use the quick access sign-in.' : 'Sign in to your employee account.'}>
      <div className={card}>
        <div className="mb-5 flex gap-1 rounded-xl bg-slate-100 p-1">
          {tab('/login', 'Password sign-in')}
          {tab('/quick-login', 'Quick login')}
        </div>
        {error && (
          <p id="login-error" role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800">
            {error}
          </p>
        )}
        {/* No "required" attributes: the lab tests submit empty and unusual values. */}
        <form method="post" action={action} className="space-y-4">
          <div>
            <label htmlFor="username" className="mb-1.5 block text-sm font-medium">Username</label>
            <input id="username" name="username" className={input} placeholder="Enter your username" autoComplete="off" autoCapitalize="none" spellCheck="false" autoFocus />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium">Password</label>
            <div className="relative">
              <input id="password" name="password" type="password" className={`${input} pr-12`} placeholder="Enter your password" />
              <button id="password-toggle" type="button" hidden aria-label="Show password" aria-pressed="false" aria-controls="password"
                className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3.5 text-slate-500 hover:text-slate-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                  <path data-slash="" d="M3 3l18 18" style={{ display: 'none' }} />
                </svg>
              </button>
            </div>
          </div>
          <button className={`${button} w-full`}>{quick ? 'Quick sign in' : 'Sign in'}</button>
        </form>
      </div>
      <script src="/static/password-toggle.js" defer />
      <p className="mt-4 text-center text-sm text-slate-500">Demo accounts are listed in the project README.</p>
    </Layout>
  );
}

function ActionCard({ href, title, text }) {
  return (
    <a href={href} className={`${card} group block transition hover:border-indigo-300 hover:shadow-md`}>
      <h2 className="font-semibold group-hover:text-indigo-700">{title} <span aria-hidden="true">&rarr;</span></h2>
      <p className="mt-1 text-sm text-slate-600">{text}</p>
    </a>
  );
}

export function DashboardPage(page) {
  const { user } = page;
  return (
    <Layout {...page} title="Dashboard" subtitle={`Hello, ${user.username}. Choose what you want to do.`}>
      <p id="logged-in-marker" data-user-id={user.id} data-username={user.username} data-role={user.role}
        className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 font-mono text-sm text-emerald-900">
        {`LOGGED-IN: ${user.username} (role: ${user.role})`}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <ActionCard href={`/profile/${user.id}`} title="My profile" text="View your name, email address and profile marker." />
        <ActionCard href="/search" title="Directory search" text="Search the company directory." />
        {user.role === 'admin' && <ActionCard href="/admin" title="Administration" text="Open the administrator panel." />}
      </div>
    </Layout>
  );
}

export function AdminPage(page) {
  return (
    <Layout {...page} title="Administration" subtitle="Restricted area for administrators.">
      <div className={card}>
        <p id="admin-marker" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 font-mono text-sm font-semibold text-amber-900">ADMIN-PANEL-MARKER</p>
        <p className="mt-4 text-slate-600">This is a harmless demonstration panel. It shows no records and performs no actions.</p>
        <a href="/dashboard" className={`${button} mt-5`}>Back to dashboard</a>
      </div>
    </Layout>
  );
}

function Detail({ label, children }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-3">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="break-all sm:col-span-2">{children}</dd>
    </div>
  );
}

export function ProfilePage({ profile, ...page }) {
  const own = page.user.id === profile.userId;
  return (
    <Layout {...page} title={own ? 'My profile' : 'Employee profile'}
      subtitle={own ? 'Your account details.' : `You are signed in as ${page.user.username} and viewing another employee.`}>
      <div className={card}>
        <div className="flex items-center gap-4 border-b border-slate-200 pb-5">
          <Avatar name={profile.displayName} large />
          <div>
            <h2 className="text-xl font-bold">{profile.displayName}</h2>
            <p className="mb-1 text-sm text-slate-500">@{profile.username}</p>
            <RoleBadge role={profile.role} />
          </div>
        </div>
        {profile.about && (
          <section className="border-b border-slate-200 py-4">
            <h3 className="text-sm font-medium text-slate-500">About</h3>
            <p className="mt-1">{profile.about}</p>
          </section>
        )}
        <dl id="profile" data-profile-id={profile.userId} data-owner={profile.username} className="divide-y divide-slate-100">
          <Detail label="Employee ID">{profile.userId}</Detail>
          <Detail label="Email">{profile.email}</Detail>
          <Detail label="Job title">{profile.jobTitle}</Detail>
          <Detail label="Department">{profile.department}</Detail>
          <Detail label="Location">{profile.location}</Detail>
          <Detail label="Joined">{profile.joined}</Detail>
          <Detail label="Profile marker"><code className="rounded bg-slate-100 px-2 py-1 text-sm">{profile.marker}</code></Detail>
        </dl>
      </div>
    </Layout>
  );
}

export function SearchPage({ q, children, ...page }) {
  return (
    <Layout {...page} title="Directory search" subtitle="Type a name or keyword, then press Search.">
      <div className={card}>
        <form method="get" action="/search" role="search" className="flex flex-col gap-3 sm:flex-row">
          <input name="q" aria-label="Search term" defaultValue={q} className={input} placeholder="Search the directory" />
          <button className={button}>Search</button>
        </form>
        <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 break-words">
          {children || <p className="text-sm text-slate-500">Your search term will appear here.</p>}
        </div>
        {q && (
          <p className="mt-3 text-sm text-slate-500">
            This demo directory returns no records. <a href="/search" className="font-medium text-indigo-700 underline">Clear search</a>
          </p>
        )}
      </div>
    </Layout>
  );
}

export function MessagePage({ title, message, ...page }) {
  return (
    <Layout {...page} narrow title={title}>
      <div className={`${card} text-center`}>
        <p className="text-slate-600">{message}</p>
        <a href={page.user ? '/dashboard' : '/login'} className={`${button} mt-5`}>
          {page.user ? 'Back to dashboard' : 'Go to sign in'}
        </a>
      </div>
    </Layout>
  );
}
