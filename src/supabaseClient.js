import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const hasValidConfig = url && anonKey && url.startsWith('http')

// Local storage helper for mock data
function getLocalData(key, defaultVal) {
  try {
    const raw = localStorage.getItem(`sentinel_${key}`)
    return raw ? JSON.parse(raw) : defaultVal
  } catch {
    return defaultVal
  }
}

function setLocalData(key, val) {
  try {
    localStorage.setItem(`sentinel_${key}`, JSON.stringify(val))
  } catch {
    // ignore
  }
}

// Initial seed
const SEED_USERS = [
  {
    id: 'user-demo-admin-1',
    email: 'admin@sentinel.org',
    password: 'password123',
    username: 'admin',
    is_admin: true,
    subscription_expiry: new Date(Date.now() + 365 * 86400000).toISOString(),
    created_at: new Date().toISOString(),
  },
  {
    id: 'user-demo-researcher-1',
    email: 'demo@sentinel.org',
    password: 'password123',
    username: 'Dr. Mwamba',
    is_admin: false,
    subscription_expiry: new Date(Date.now() + 30 * 86400000).toISOString(),
    created_at: new Date().toISOString(),
  },
]

const SEED_KEYS = [
  {
    id: 'key-1',
    code: 'SENT-DEMO-2026-KEY1',
    price_zmw: 550,
    duration_days: 365,
    is_used: false,
    used_by: null,
    used_at: null,
    note: 'Demo Key for Trial / Evaluation',
    created_at: new Date().toISOString(),
  },
  {
    id: 'key-2',
    code: 'SENT-LUWI-9821-X4K9',
    price_zmw: 550,
    duration_days: 365,
    is_used: false,
    used_by: null,
    used_at: null,
    note: 'District Health Office',
    created_at: new Date().toISOString(),
  },
]

const SEED_RUNS = [
  {
    id: 'run-demo-1',
    owner: 'user-demo-admin-1',
    location: 'District Health Campus',
    disease: 'Measles',
    population: 1200,
    initial_exposed: 0,
    initial_infected: 3,
    days: 90,
    beta: 0.40,
    gamma: 0.08,
    sigma: 0.14,
    mu: 0.003,
    vaccination_rate: 0.0,
    weather_amplitude: 0.0,
    campus_area_m2: 2500,
    density_modifier: 0.5,
    effective_beta: 0.2,
    method: 'rk4',
    r0: 4.82,
    peak_infected: 284,
    total_deaths: 11,
    created_at: new Date(Date.now() - 86400000).toISOString(),
    results_json: {
      location: 'District Health Campus',
      disease: 'Measles',
      population: 1200,
      initial_infected: 3,
      initial_exposed: 0,
      days: 90,
      beta: 0.40,
      gamma: 0.08,
      sigma: 0.14,
      mu: 0.003,
      vaccination_rate: 0.0,
      weather_amplitude: 0.0,
      campus_area_m2: 2500,
      density_modifier: 0.5,
      effective_beta: 0.2,
      method: 'rk4',
      r0: 4.82,
      S: Array.from({ length: 91 }, (_, i) => Math.max(0, 1197 - i * 12)),
      E: Array.from({ length: 91 }, (_, i) => Math.round(50 * Math.sin((i / 90) * Math.PI))),
      I: Array.from({ length: 91 }, (_, i) => Math.round(284 * Math.sin((i / 90) * Math.PI))),
      R: Array.from({ length: 91 }, (_, i) => Math.min(1150, Math.round(i * 12.8))),
      D: Array.from({ length: 91 }, (_, i) => Math.min(11, Math.round(i * 0.12))),
      peak_day: 42,
      peak_infected: 284,
      peak_exposed: 50,
      total_infected: 1161,
      total_recovered: 1150,
      total_deaths: 11,
      never_infected: 39,
    },
  },
]

function createMockSupabaseClient() {
  console.info('[Sentinel] Running in local mock database mode (Supabase credentials not set or in offline sandbox).')

  let listeners = []

  const authState = {
    get users() { return getLocalData('users', SEED_USERS) },
    set users(v) { setLocalData('users', v) },
    get currentSession() {
      const s = getLocalData('auth_session', null)
      if (s) return s
      // Default to demo admin session for seamless first-load preview
      const defaultUser = this.users[0]
      const sess = {
        user: { id: defaultUser.id, email: defaultUser.email, user_metadata: { username: defaultUser.username } },
        access_token: 'mock-token-admin',
      }
      setLocalData('auth_session', sess)
      return sess
    },
    set currentSession(v) {
      setLocalData('auth_session', v)
      listeners.forEach((cb) => cb(v ? 'SIGNED_IN' : 'SIGNED_OUT', v))
    },
  }

  function getTableData(tableName) {
    if (tableName === 'profiles') {
      return authState.users.map((u) => ({
        id: u.id,
        username: u.username,
        is_admin: !!u.is_admin,
        subscription_expiry: u.subscription_expiry,
        activated_key_id: u.activated_key_id || null,
        created_at: u.created_at,
      }))
    }
    if (tableName === 'simulation_runs') return getLocalData('runs', SEED_RUNS)
    if (tableName === 'product_keys') return getLocalData('product_keys', SEED_KEYS)
    if (tableName === 'mock_payments') return getLocalData('mock_payments', [])
    if (tableName === 'support_threads') return getLocalData('support_threads', [])
    if (tableName === 'support_messages') return getLocalData('support_messages', [])
    return []
  }

  function setTableData(tableName, items) {
    if (tableName === 'profiles') {
      const currentUsers = [...authState.users]
      items.forEach((profile) => {
        const idx = currentUsers.findIndex((u) => u.id === profile.id)
        if (idx !== -1) {
          currentUsers[idx] = { ...currentUsers[idx], ...profile }
        }
      })
      authState.users = currentUsers
      return
    }
    setLocalData(tableName, items)
  }

  const queryBuilder = (tableName) => {
    let filters = []
    let orders = []
    let limitCount = null
    let isSingle = false
    let isDelete = false
    let updatePayload = null
    let insertPayload = null
    let selectFields = '*'

    const builder = {
      select(fields = '*') {
        selectFields = fields
        return builder
      },
      eq(column, value) {
        filters.push({ column, value })
        return builder
      },
      order(column, { ascending = true } = {}) {
        orders.push({ column, ascending })
        return builder
      },
      limit(n) {
        limitCount = n
        return builder
      },
      single() {
        isSingle = true
        return builder
      },
      insert(payload) {
        insertPayload = payload
        return builder
      },
      update(payload) {
        updatePayload = payload
        return builder
      },
      delete() {
        isDelete = true
        return builder
      },
      async then(onfulfilled, onrejected) {
        try {
          let rows = [...getTableData(tableName)]

          // Handle insert
          if (insertPayload) {
            const itemsToInsert = Array.isArray(insertPayload) ? insertPayload : [insertPayload]
            const inserted = itemsToInsert.map((item) => ({
              id: item.id || `mock-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              ...item,
            }))
            rows = [...inserted, ...rows]
            setTableData(tableName, rows)
            const resultData = isSingle ? inserted[0] : (Array.isArray(insertPayload) ? inserted : inserted[0])
            const res = { data: resultData, error: null }
            return onfulfilled ? onfulfilled(res) : res
          }

          // Handle update
          if (updatePayload) {
            rows = rows.map((row) => {
              const matches = filters.every((f) => row[f.column] === f.value)
              return matches ? { ...row, ...updatePayload, updated_at: new Date().toISOString() } : row
            })
            setTableData(tableName, rows)
            const updatedRows = rows.filter((row) => filters.every((f) => row[f.column] === f.value))
            const res = { data: isSingle ? updatedRows[0] : updatedRows, error: null }
            return onfulfilled ? onfulfilled(res) : res
          }

          // Handle delete
          if (isDelete) {
            const remaining = rows.filter((row) => !filters.every((f) => row[f.column] === f.value))
            setTableData(tableName, remaining)
            const res = { data: null, error: null }
            return onfulfilled ? onfulfilled(res) : res
          }

          // Handle select filtering
          let result = rows.filter((row) =>
            filters.every((f) => row[f.column] === f.value)
          )

          // Handle profiles joined data (e.g. profiles(username))
          if (selectFields.includes('profiles')) {
            const users = authState.users
            result = result.map((row) => {
              const u = users.find((usr) => usr.id === (row.owner || row.sender || row.used_by))
              return {
                ...row,
                profiles: u ? { username: u.username, is_admin: !!u.is_admin } : { username: 'user', is_admin: false },
              }
            })
          }

          // Handle ordering
          orders.forEach(({ column, ascending }) => {
            result.sort((a, b) => {
              if (a[column] < b[column]) return ascending ? -1 : 1
              if (a[column] > b[column]) return ascending ? 1 : -1
              return 0
            })
          })

          if (limitCount != null) {
            result = result.slice(0, limitCount)
          }

          let finalData = isSingle ? (result[0] || null) : result
          const res = { data: finalData, error: null }
          return onfulfilled ? onfulfilled(res) : res
        } catch (err) {
          const res = { data: null, error: { message: err.message } }
          return onfulfilled ? onfulfilled(res) : res
        }
      },
    }

    return builder
  }

  return {
    auth: {
      async getSession() {
        return { data: { session: authState.currentSession }, error: null }
      },
      onAuthStateChange(callback) {
        listeners.push(callback)
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                listeners = listeners.filter((cb) => cb !== callback)
              },
            },
          },
        }
      },
      async signUp({ email, password, options }) {
        const users = authState.users
        if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
          return { data: { user: null, session: null }, error: { message: 'User already registered' } }
        }
        const newUser = {
          id: `user-${Date.now()}`,
          email,
          password,
          username: options?.data?.username || email.split('@')[0],
          is_admin: false,
          subscription_expiry: null,
          created_at: new Date().toISOString(),
        }
        authState.users = [...users, newUser]
        const session = {
          user: { id: newUser.id, email: newUser.email, user_metadata: { username: newUser.username } },
          access_token: `mock-token-${newUser.id}`,
        }
        authState.currentSession = session
        return { data: { user: session.user, session }, error: null }
      },
      async signInWithPassword({ email, password }) {
        const users = authState.users
        const user = users.find(
          (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
        )
        if (!user) {
          return { data: { user: null, session: null }, error: { message: 'Invalid email or password' } }
        }
        const session = {
          user: { id: user.id, email: user.email, user_metadata: { username: user.username } },
          access_token: `mock-token-${user.id}`,
        }
        authState.currentSession = session
        return { data: { user: session.user, session }, error: null }
      },
      async signOut() {
        authState.currentSession = null
        return { error: null }
      },
    },
    from(tableName) {
      return queryBuilder(tableName)
    },
    async rpc(funcName, params) {
      if (funcName === 'redeem_product_key') {
        const code = (params?.key_code || '').trim().toUpperCase()
        const keys = getLocalData('product_keys', SEED_KEYS)
        const key = keys.find((k) => k.code.toUpperCase() === code)
        if (!key) {
          return { data: [{ success: false, message: 'That product key was not found.', new_expiry: null }], error: null }
        }
        if (key.is_used) {
          return { data: [{ success: false, message: 'That product key has already been used.', new_expiry: null }], error: null }
        }
        const session = authState.currentSession
        const userId = session?.user?.id
        const newKeys = keys.map((k) => (k.id === key.id ? { ...k, is_used: true, used_by: userId, used_at: new Date().toISOString() } : k))
        setLocalData('product_keys', newKeys)

        const users = authState.users
        const base = new Date()
        const newExpiry = new Date(base.getTime() + (key.duration_days || 365) * 86400000).toISOString()
        const updatedUsers = users.map((u) => (u.id === userId ? { ...u, subscription_expiry: newExpiry, activated_key_id: key.id } : u))
        authState.users = updatedUsers

        return {
          data: [{ success: true, message: 'Key redeemed — subscription extended.', new_expiry: newExpiry }],
          error: null,
        }
      }
      return { data: null, error: { message: `Unknown RPC function: ${funcName}` } }
    },
  }
}

export const supabase = hasValidConfig
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : createMockSupabaseClient()

