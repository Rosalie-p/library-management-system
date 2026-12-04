import { createContext, useContext, useMemo, useState } from 'react'

const TOKEN_KEY = 'token'

const AuthContext = createContext(null)

// read the payload of a JWT (this is only for display; the API checks the signature)
function decodeToken(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload))
  } catch {
    return null
  }
}

// restore a saved token, ignoring ones that are malformed or expired
function readToken() {
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) return null
    const payload = decodeToken(token)
    if (!payload || (payload.exp && payload.exp * 1000 < Date.now())) {
      localStorage.removeItem(TOKEN_KEY)
      return null
    }
    return token
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(readToken)

  const value = useMemo(() => {
    const payload = token ? decodeToken(token) : null
    return {
      token,
      isAuthenticated: !!token,
      user: payload
        ? { id: payload.sub, email: payload.email, role: payload.role }
        : null,
      login: (newToken) => {
        try {
          localStorage.setItem(TOKEN_KEY, newToken)
        } catch {
          // storage blocked: the user stays logged in until they refresh
        }
        setToken(newToken)
      },
      logout: () => {
        try {
          localStorage.removeItem(TOKEN_KEY)
        } catch {
          // ignore
        }
        setToken(null)
      },
    }
  }, [token])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}