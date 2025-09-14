// lib/react-query/useAuth.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, tokenStore } from "../api/axios"

type Role = "admin" | "user"
type User = { id: string; email: string; role: Role; isVerified?: boolean }
type AuthPayload = { email: string; password: string }
type RegisterPayload = { email: string; password: string }
type VerifyPayload = { email: string; code: string }
export type LoginResponse = { accessToken: string; refreshToken: string; user: User }

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000"

export function useRegister() {
  return useMutation({
    mutationFn: async (payload: RegisterPayload) => {
      const { data } = await api.post("/api/auth/register", payload)
      return data as { message: string; user: { id: string; email: string; role: Role } }
    },
  })
}

export function useVerifyEmail() {
  return useMutation({
    mutationFn: async (payload: VerifyPayload) => {
      const { data } = await api.post("/api/auth/verify-email", payload)
      return data as { message: string }
    },
  })
}

export function useLogin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: AuthPayload) => {
      const { data } = await api.post("/api/auth/login", payload)
      const res = data as LoginResponse
      tokenStore.set(res.accessToken, res.refreshToken)
      return res
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  })
}

/** Google login via popup + postMessage */
// export function useGoogleLogin() {
//   const qc = useQueryClient()
//   return useMutation({
//     mutationFn: async (popup: Window) => {
//       // In dev, allow any origin to avoid localhost/127.0.0.1 mismatches.
//       const ALLOW_ANY_ORIGIN = true
//       const apiOrigin = (() => {
//         try { return new URL(API_BASE).origin } catch { return "*" }
//       })()

//       const res = await new Promise<LoginResponse>((resolve, reject) => {
//         let timeoutId: number | null = null

//         const cleanup = () => {
//           window.removeEventListener("message", handleMessage as any)
//           if (timeoutId) window.clearTimeout(timeoutId)
//           try { popup.close() } catch {}
//         }

//         const handleMessage = (ev: MessageEvent) => {
//           // Only accept the message from THIS popup
//           if (ev.source !== popup) return

//           if (!ALLOW_ANY_ORIGIN) {
//             if (apiOrigin !== "*" && ev.origin !== apiOrigin) return
//           }

//           console.log("[oauth] message received:", ev.origin, ev.data)
//           const payload = (ev.data ?? {}) as any
//           if (payload?.type === "google-auth-success" && payload?.data) {
//             cleanup()
//             resolve(payload.data as LoginResponse)
//           }
//         }

//         window.addEventListener("message", handleMessage as any)

//         // Hard timeout so we don’t hang forever
//         timeoutId = window.setTimeout(() => {
//           cleanup()
//           reject(new Error("Timed out waiting for Google sign-in to complete"))
//         }, 10_000)
//       })

//       console.log("[oauth] tokens:", res)
//       tokenStore.set(res.accessToken, res.refreshToken)
//       return res
//     },
//     onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
//   })
// }


// hooks/react-query/useAuth.ts (replace the useGoogleLogin implementation)
// hooks/react-query/useAuth.ts
// hooks/react-query/useAuth.ts
export function useGoogleLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (popup: Window) => {
      const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000").origin;
      const appOrigin = window.location.origin; // http://localhost:3000
      const allowed = new Set([apiOrigin, appOrigin]);

      const res = await new Promise<LoginResponse>((resolve, reject) => {
        let timeoutId: number | null = null;
        let resolved = false;

        const clean = () => {
          window.removeEventListener("message", onMessage as any);
          window.removeEventListener("storage", onStorage as any);
          if (timeoutId) window.clearTimeout(timeoutId);
          try { popup.close(); } catch {}
        };

        // 1) postMessage path (from /oauth/finish)
        const onMessage = (ev: MessageEvent) => {
          if (!allowed.has(ev.origin)) return;
          const payload = (ev.data ?? {}) as any;
          if (payload?.type === "google-auth-success" && payload?.data?.accessToken) {
            if (resolved) return;
            resolved = true;
            clean();
            resolve(payload.data as LoginResponse);
          }
        };

        // 2) storage path (same-origin tokens written by /oauth/finish)
        const onStorage = (ev: StorageEvent) => {
          if (ev.key === "accessToken" && ev.newValue && !resolved) {
            const at = ev.newValue;
            const rt = localStorage.getItem("refreshToken") || undefined;
            // we still need 'user' for redirect-by-role; fetch it quickly
            fetch(`${appOrigin}/api/users/me`, { // if you proxy; otherwise use API_BASE
              headers: { Authorization: `Bearer ${at}` },
            })
              .then(r => r.json())
              .then(user => {
                resolved = true;
                clean();
                resolve({ accessToken: at, refreshToken: rt as any, user });
              })
              .catch(() => {
                // even if /me fails, resolve with tokens; caller can handle /me
                resolved = true;
                clean();
                resolve({ accessToken: at, refreshToken: rt as any, user: { id: "", email: "", role: "user" } as any });
              });
          }
        };

        window.addEventListener("message", onMessage as any);
        window.addEventListener("storage", onStorage as any);

        // 30s timeout
        timeoutId = window.setTimeout(() => {
          if (!resolved) {
            clean();
            reject(new Error("Timed out waiting for Google sign-in to complete"));
          }
        }, 30000);
      });

      tokenStore.set(res.accessToken, res.refreshToken);
      return res;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });
}




export function useLogout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const rt = tokenStore.getRefresh()
      if (rt) {
        await api.post("/api/auth/logout", { refreshToken: rt }).catch(() => {})
      }
      tokenStore.clear()
      return { message: "Logged out" }
    },
    onSuccess: () => qc.removeQueries({ queryKey: ["me"] }),
  })
}

export function useMe(enabled = true) {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data } = await api.get("/api/users/me")
      return data as User
    },
    enabled,
    staleTime: 60_000,
    retry: (count, error: any) => {
      if (String(error?.message || "").toLowerCase().includes("unauthorized")) return false
      return count < 2
    },
  })
}
