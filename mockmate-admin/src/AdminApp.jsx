import { useEffect, useState } from 'react'

const stats = [
  { icon: '👥', label: 'Total Users', key: 'totalUsers', tone: 'violet' },
  { icon: '🎤', label: 'Interviews Taken', key: 'interviewsTaken', tone: 'cyan' },
  { icon: '📊', label: 'Average Score', key: 'averageScore', tone: 'green' },
  { icon: '⚡', label: 'Active Today', key: 'activeToday', tone: 'amber' },
]

const initialUsers = []

const activity = [0, 0, 0, 0, 0, 0, 0]
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const initialCategories = []

function AdminLogin({ onLogin }) {
  const [credentials, setCredentials] = useState({ username: '', password: '' })
  const [error, setError] = useState('')

  const submitLogin = (event) => {
    event.preventDefault()
    if (credentials.username === 'admin' && credentials.password === 'admin123') {
      onLogin()
      return
    }
    setError('Incorrect username or password.')
  }

  return (
    <div className="login-shell">
      <div className="login-glow" />
      <form className="login-card" onSubmit={submitLogin}>
        <div className="login-brand"><span className="brand-mark">🎯</span><span>MockMate</span></div>
        <div className="login-badge">🔐 ADMIN ACCESS</div>
        <h1>Welcome back</h1>
        <p className="login-copy">Sign in to manage your interview platform.</p>
        <label htmlFor="admin-username">Username</label>
        <input id="admin-username" autoComplete="username" placeholder="Enter username" value={credentials.username} onChange={(event) => setCredentials({ ...credentials, username: event.target.value })} />
        <label htmlFor="admin-password">Password</label>
        <input id="admin-password" type="password" autoComplete="current-password" placeholder="Enter password" value={credentials.password} onChange={(event) => setCredentials({ ...credentials, password: event.target.value })} />
        {error && <div className="login-error">{error}</div>}
        <button className="login-button" type="submit">Sign in to Dashboard →</button>
        <div className="demo-credentials">Demo login: <strong>admin</strong> / <strong>admin123</strong></div>
      </form>
    </div>
  )
}

function OverviewPage({ showNotice, onNavigate, statsData }) {
  return <>
    <section className="stats-grid">
      {stats.map((stat) => <article className={`stat-card ${stat.tone}`} key={stat.label}><div className="stat-top"><span className="stat-icon">{stat.icon}</span><span className="change">Live</span></div><strong>{statsData[stat.key]}{stat.key === 'averageScore' ? '%' : ''}</strong><span>{stat.label}</span></article>)}
    </section>
    <section className="content-grid">
      <article className="panel activity-panel"><div className="panel-heading"><div><h2>Interview activity</h2><p>Completed sessions across the platform</p></div><button className="select-button" onClick={() => showNotice('Showing the last 7 days.')}>Last 7 days⌄</button></div><div className="chart"><div className="chart-scale"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div><div className="bars">{activity.map((height, index) => <div className="bar-column" key={days[index]}><div className={`bar ${index === 5 ? 'highlight' : ''}`} style={{ height: `${height}%` }} /><span>{days[index]}</span></div>)}</div></div></article>
      <article className="panel"><div className="panel-heading"><div><h2>Track performance</h2><p>Average score by category</p></div><span className="panel-icon">◎</span></div><div className="performance-list"><div className="empty-state-box">No category data yet. Add your first interview track from Settings.</div></div></article>
    </section>
    <section className="panel quick-actions"><div><h2>Admin shortcuts</h2><p>Jump into the areas you manage most.</p></div><div className="quick-action-grid"><button onClick={() => onNavigate('users')}>👥 Manage users <span>→</span></button><button onClick={() => onNavigate('analytics')}>📈 Review analytics <span>→</span></button><button onClick={() => onNavigate('settings')}>⚙ Configure platform <span>→</span></button></div></section>
  </>
}

function UsersPage({ users, setUsers, showNotice }) {
  const [selectedUserId, setSelectedUserId] = useState(null)
  const selectedUser = users.find((user) => user.id === selectedUserId)
  const editUser = (user) => {
    const name = window.prompt('Update user name', user.name)
    if (name?.trim()) setUsers(users.map((item) => item.id === user.id ? { ...item, name: name.trim() } : item))
    const email = window.prompt('Update email address', user.email)
    if (email?.trim()) setUsers(users.map((item) => item.id === user.id ? { ...item, email: email.trim(), verified: false } : item))
    showNotice('User details updated.')
  }
  const deleteUser = (user) => {
    if (window.confirm(`Delete ${user.name}?`)) {
      setUsers(users.filter((item) => item.id !== user.id))
      showNotice(`${user.name} deleted.`)
    }
  }
  const verifyUser = (user) => {
    setUsers(users.map((item) => item.id === user.id ? { ...item, verified: true } : item))
    showNotice(`${user.email} verified.`)
  }

  return <>
    <div className="page-intro"><div><h2>User management</h2><p>Edit profiles, verify email addresses, review history, or remove users.</p></div><button className="primary-button" onClick={() => showNotice('Invite link copied to clipboard.')}>＋ Invite user</button></div>
    {users.length === 0 ? (
      <section className="panel users-panel"><div className="empty-state-box">No users added yet. Add your first user from this panel.</div></section>
    ) : (
      <>
        <section className="panel users-panel"><div className="table-wrap"><div className="user-row management-head"><span>User</span><span>Track</span><span>Verification</span><span>Actions</span></div>{users.map((user) => <div className="user-row management-row" key={user.id}><div className="user-cell"><span className={`user-avatar ${user.color}`}>{user.name[0]}</span><span><strong>{user.name}</strong><small>{user.email}</small></span></div><span className="muted">{user.track}</span><span className={`verification ${user.verified ? 'verified' : 'unverified'}`}>{user.verified ? '✓ Verified' : '○ Unverified'}{!user.verified && <button onClick={() => verifyUser(user)}>Verify</button>}</span><div className="row-actions"><button onClick={() => setSelectedUserId(user.id)}>Details</button><button onClick={() => editUser(user)}>Edit</button><button className="danger-text" onClick={() => deleteUser(user)}>Delete</button></div></div>)}</div></section>
        {selectedUser && <section className="detail-grid"><article className="panel detail-card"><div className="detail-heading"><div className={`large-avatar ${selectedUser.color}`}>{selectedUser.name[0]}</div><div><h2>{selectedUser.name}</h2><p>{selectedUser.email}</p></div><button className="close-button" onClick={() => setSelectedUserId(null)}>×</button></div><div className="detail-facts"><span><small>Track</small><strong>{selectedUser.track}</strong></span><span><small>Joined</small><strong>{selectedUser.joined}</strong></span><span><small>Latest score</small><strong>{selectedUser.score}</strong></span></div></article><article className="panel history-card"><div className="panel-heading"><div><h2>Interview history</h2><p>All completed sessions for this user</p></div><span className="panel-icon">◷</span></div>{selectedUser.history?.length ? selectedUser.history.map((item) => <div className="history-row" key={item.id}><div><strong>{item.category}</strong><small>{item.date} · {item.questions} questions</small></div><b>{item.score}</b></div>) : <div className="empty-state-box">No interview history yet.</div>}</article></section>}
      </>
    )}
  </>
}

function AnalyticsPage() {
  return <><div className="page-intro"><div><h2>Analytics</h2><p>Understand how users practice and where they improve.</p></div><span className="range-label">No data yet</span></div><section className="analytics-grid"><article className="panel analytics-hero"><span className="analytics-kicker">COMPLETION RATE</span><strong>0%</strong><p>No completed interviews yet.</p><div className="mini-line"><i style={{ height: '0%' }} /><i style={{ height: '0%' }} /><i style={{ height: '0%' }} /><i style={{ height: '0%' }} /><i style={{ height: '0%' }} /><i style={{ height: '0%' }} /><i style={{ height: '0%' }} /></div></article><article className="panel"><div className="panel-heading"><div><h2>Score distribution</h2><p>Users by performance band</p></div></div><div className="distribution"><span style={{ width: '0%' }}>0–49 <b>0%</b></span><span style={{ width: '0%' }}>50–69 <b>0%</b></span><span style={{ width: '0%' }}>70–89 <b>0%</b></span><span style={{ width: '0%' }}>90–100 <b>0%</b></span></div></article></section><section className="panel"><div className="panel-heading"><div><h2>Category insights</h2><p>Questions answered and average score by track</p></div></div><div className="empty-state-box">No interview results yet. Once users complete interviews, analytics will appear here.</div></section></>
}

function SettingsPage({ categories, setCategories, showNotice }) {
  const [newCategory, setNewCategory] = useState('')
  const [platformName, setPlatformName] = useState('MockMate AI Interview')
  const addCategory = (event) => { event.preventDefault(); if (newCategory.trim() && !categories.includes(newCategory.trim())) { setCategories([...categories, newCategory.trim()]); setNewCategory(''); showNotice('Interview category added.') } }
  const removeCategory = (category) => { setCategories(categories.filter((item) => item !== category)); showNotice(`${category} removed.`) }
  return <><div className="page-intro"><div><h2>Settings</h2><p>Control platform identity, interview categories, and admin preferences.</p></div><button className="primary-button" onClick={() => showNotice('Settings saved successfully.')}>Save changes</button></div><section className="settings-grid"><article className="panel settings-card"><h2>Platform details</h2><p>These details appear across the user experience.</p><label>Platform name<input value={platformName} onChange={(event) => setPlatformName(event.target.value)} /></label><label>Support email<input defaultValue="support@mockmate.ai" type="email" /></label><label className="toggle-line"><span><strong>Email notifications</strong><small>Notify admins about new registrations</small></span><input type="checkbox" defaultChecked /></label></article><article className="panel settings-card"><div className="panel-heading"><div><h2>Interview categories</h2><p>Add or remove tracks available to users.</p></div><span className="panel-icon">✦</span></div><form className="add-category" onSubmit={addCategory}><input placeholder="New category name" value={newCategory} onChange={(event) => setNewCategory(event.target.value)} /><button className="primary-button" type="submit">Add</button></form>{categories.length === 0 ? <div className="empty-state-box">No categories added yet. Create your first job category here.</div> : <div className="category-list">{categories.map((category) => <div className="category-item" key={category}><span>▦</span><strong>{category}</strong><button onClick={() => removeCategory(category)} aria-label={`Remove ${category}`}>×</button></div>)}</div>}</article></section></>
}

function AdminApp() {
  const [notice, setNotice] = useState('')
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [activeSection, setActiveSection] = useState('overview')
  const [userRecords, setUserRecords] = useState(initialUsers)
  const [categories, setCategories] = useState(initialCategories)
  const [usersLoading, setUsersLoading] = useState(false)
  const [statsData, setStatsData] = useState({ totalUsers: 0, interviewsTaken: 0, averageScore: 0, activeToday: 0 })
  const showNotice = (message) => { setNotice(message); window.setTimeout(() => setNotice(''), 2600) }
  const loadUsers = async () => {
    setUsersLoading(true)
    try {
      const response = await fetch('/api/admin/users')
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not load users.')
      setUserRecords(data.users)
    } catch (error) {
      setUserRecords([])
      showNotice(error.message)
    } finally {
      setUsersLoading(false)
    }
  }
  const loadStats = async () => {
    try {
      const response = await fetch('/api/admin/stats')
      const data = await response.json()
      if (response.ok) setStatsData(data)
    } catch {
      showNotice('Unable to load dashboard stats.')
    }
  }
  useEffect(() => {
    if (!isAuthenticated) return undefined
    loadUsers()
    loadStats()
    const refreshTimer = window.setInterval(() => { loadUsers(); loadStats() }, 5000)
    return () => window.clearInterval(refreshTimer)
  }, [isAuthenticated])
  const navigate = (section) => { setActiveSection(section); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const pageTitles = { overview: 'Platform overview', users: 'Users', analytics: 'Analytics', settings: 'Settings' }
  if (!isAuthenticated) return <AdminLogin onLogin={() => setIsAuthenticated(true)} />
  return <div className="admin-shell">
    {notice && <div className="toast">{notice}</div>}
    <aside className="sidebar"><div className="brand"><span className="brand-mark">🎯</span><span>MockMate</span></div><div className="workspace-label">WORKSPACE</div><nav className="side-nav">{[['overview', '▦', 'Overview'], ['users', '👥', 'Users'], ['analytics', '📈', 'Analytics'], ['settings', '⚙', 'Settings']].map(([id, icon, label]) => <button className={`side-link ${activeSection === id ? 'active' : ''}`} onClick={() => navigate(id)} key={id}><span>{icon}</span>{label}</button>)}</nav><div className="sidebar-footer"><div className="admin-profile"><span className="avatar">A</span><span><strong>Administrator</strong><small>admin@mockmate.ai</small></span></div></div></aside>
    <main className="main-content"><header className="topbar"><div><p className="eyebrow">FRIDAY, AUGUST 21, 2026</p><h1>{pageTitles[activeSection]}</h1></div><div className="top-actions"><span className="live-dot"><i /> Live data</span><button className="icon-button" onClick={() => { loadUsers(); loadStats() }} disabled={usersLoading} aria-label="Refresh dashboard">↻</button><button className="icon-button" onClick={() => showNotice('No new notifications.')}>🔔</button><button className="admin-chip" onClick={() => setIsAuthenticated(false)}>A <span>Admin</span></button></div></header>{activeSection === 'overview' && <OverviewPage showNotice={showNotice} onNavigate={navigate} statsData={statsData} />}{activeSection === 'users' && <UsersPage users={userRecords} setUsers={setUserRecords} showNotice={showNotice} />}{activeSection === 'analytics' && <AnalyticsPage />}{activeSection === 'settings' && <SettingsPage categories={categories} setCategories={setCategories} showNotice={showNotice} />}</main>
  </div>
}

export default AdminApp
