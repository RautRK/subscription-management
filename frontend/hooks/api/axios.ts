// lib/api/axios.ts
import axios, { AxiosError, AxiosRequestConfig } from "axios"

const ACCESS_KEY = "accessToken"
const REFRESH_KEY = "refreshToken"
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000"

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: false,
  headers: { Accept: "application/json" },
  timeout: 15000,
})

// attach access token
api.interceptors.request.use((config) => {
  const token = typeof window !== "undefined" ? localStorage.getItem(ACCESS_KEY) : null
  if (token) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// friendly error message
const toMessage = (err: unknown) => {
  const e = err as AxiosError<any>
  return e?.response?.data?.message || e?.message || "Unexpected error. Please try again."
}

// --- single-flight refresh ---
let refreshing = false
type Waiter = {
  resolve: (t: string) => void
  reject: (err: any) => void
}
let queue: Waiter[] = []

async function refreshAccessToken() {
  refreshing = true
  try {
    const rt = typeof window !== "undefined" ? localStorage.getItem(REFRESH_KEY) : null
    if (!rt) throw new Error("No refresh token")

    // call raw axios to avoid interceptor recursion
    const { data } = await axios.post(`${API_BASE}/api/auth/refresh`, { refreshToken: rt })
    const { accessToken, refreshToken } = data || {}
    if (!accessToken) throw new Error("No access token from refresh")

    if (typeof window !== "undefined") {
      localStorage.setItem(ACCESS_KEY, accessToken)
      if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken)
    }

    // wake everyone waiting
    queue.forEach(w => w.resolve(accessToken))
    queue = []

    return accessToken
  } catch (err) {
    // reject everyone waiting
    queue.forEach(w => w.reject(err))
    queue = []
    throw err
  } finally {
    refreshing = false
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<any>) => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean }
    const status = error.response?.status

    if (status === 401 && !original?._retry) {
      original._retry = true

      // another refresh in-flight → wait for it
      if (refreshing) {
        return new Promise((resolve, reject) => {
          queue.push({
            resolve: (newAT: string) => {
              try {
                original.headers = original.headers ?? {}
                original.headers.Authorization = `Bearer ${newAT}`
                resolve(api(original))
              } catch (e) { reject(e) }
            },
            reject: (err: any) => reject(err),
          })
        })
      }

      // start a refresh
      try {
        const newToken = await refreshAccessToken()
        original.headers = original.headers ?? {}
        original.headers.Authorization = `Bearer ${newToken}`
        return api(original)
      } catch {
        // hard logout on refresh failure
        if (typeof window !== "undefined") {
          localStorage.removeItem(ACCESS_KEY)
          localStorage.removeItem(REFRESH_KEY)
        }
      }
    }

    return Promise.reject(new Error(toMessage(error)))
  }
)

export const tokenStore = {
  set(accessToken?: string, refreshToken?: string) {
    if (typeof window === "undefined") return
    if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken)
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken)
  },
  clear() {
    if (typeof window === "undefined") return
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
  getAccess() {
    return typeof window !== "undefined" ? localStorage.getItem(ACCESS_KEY) : null
  },
  getRefresh() {
    return typeof window !== "undefined" ? localStorage.getItem(REFRESH_KEY) : null
  },
}
