'use client';

import * as React from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

// shadcn/ui
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { api } from '@/hooks/api/axios'; // our api client

// react-query hooks
import { useLogin, useRegister, useVerifyEmail, useGoogleLogin } from '@/hooks/react-query/useAuth';

// sonner
import { toast } from 'sonner';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? 'http://localhost:4000';

export default function AuthPage() {
  const router = useRouter();

  const [tab, setTab] = useState<'login' | 'register'>('login');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');

  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');

  const [needsVerify, setNeedsVerify] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState('');
  const [verifyCode, setVerifyCode] = useState('');

  const registerMut = useRegister();
  const verifyMut = useVerifyEmail();
  const loginMut = useLogin();
  const googleMut = useGoogleLogin(); // expects a Window param

  function showError(prefix: string, err: unknown) {
    const e = err as any;
    const msg =
      e?.message ??
      (Array.isArray(e?.details) ? e.details.map((d: any) => `${d.field}: ${d.msg}`).join(', ') : 'Unknown error');
    toast.error(`${prefix}`, { description: msg });
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!regEmail || !regPass) {
      toast.warning('Missing fields', { description: 'Email and password are required.' });
      return;
    }
    try {
      await registerMut.mutateAsync({ email: regEmail, password: regPass });
      setNeedsVerify(true);
      setVerifyEmail(regEmail);
      setTab('register');
      toast.success('Registered', {
        description: 'We sent you a 6-digit code. Check your email (or server console in dev).',
      });
    } catch (err) {
      showError('Register failed', err);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!verifyEmail || !verifyCode) {
      toast.warning('Missing fields', { description: 'Email and code are required.' });
      return;
    }
    try {
      await verifyMut.mutateAsync({ email: verifyEmail, code: verifyCode });
      toast.success('Email verified', { description: 'You can now log in.' });
      setNeedsVerify(false);
      setVerifyCode('');
      setTab('login');
    } catch (err) {
      showError('Verification failed', err);
    }
  }

  function redirectByRole(role?: string) {
    const roleToPath: Record<string, string> = {
      admin: '/dashboard',
      user: '/user',
    };
    const dest = (role && roleToPath[role]) || '/';
    router.replace(dest);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!loginEmail || !loginPass) {
      toast.warning('Missing fields', { description: 'Email and password are required.' });
      return;
    }
    try {
      const res = await loginMut.mutateAsync({ email: loginEmail, password: loginPass });
      toast.success('Logged in', { description: `Welcome ${res.user.email}` });
      redirectByRole(res?.user?.role);
    } catch (err) {
      showError('Login failed', err);
    }
  }

  // ✅ Open popup synchronously, then pass it to the mutation
// async function handleGoogle() {
//   try {
//     const width = 500, height = 600
//     const left = window.screenX + (window.outerWidth - width) / 2
//     const top = window.screenY + (window.outerHeight - height) / 2

//     // Open synchronously (no "noopener"), then navigate
//     const popup = window.open(
//       "",
//       "google_oauth",
//       `width=${width},height=${height},left=${left},top=${top},resizable=no,scrollbars=yes`
//     )
//     if (!popup) throw new Error("Popup blocked. Please allow popups for this site.")
//     popup.location.href = `${API_BASE}/api/auth/google`

//     // Wait for postMessage, tokens saved inside the hook
//     const res = await googleMut.mutateAsync(popup)

//     // === Sanity check WITHOUT interceptors ===
//     // If this 401s, you’ll see the status and body in the console.
//     const at = localStorage.getItem("accessToken")
//     const meResp = await fetch(`${API_BASE}/api/users/me`, {
//       headers: { Authorization: at ? `Bearer ${at}` : "" },
//     })

//     const meText = await meResp.text()
//     console.log("[oauth] /me status:", meResp.status, "body:", meText)
//     if (!meResp.ok) {
//       throw new Error(`/me failed with ${meResp.status}: ${meText}`)
//     }

//     // All good → redirect
//     toast.success("Logged in with Google", { description: `Welcome ${res.user.email}` })
//     redirectByRole(res?.user?.role) // or: router.replace("/user")

//   } catch (err) {
//     const e = err as any
//     console.error("[google] login error:", e)
//     // Show more detail if we have it
//     const description = e?.message ?? "Unexpected error"
//     toast.error("Google login failed", { description })
//   }
// }

async function handleGoogle() {
  try {
    const width = 500, height = 600;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;

    // Open synchronously (no "noopener")
    const popup = window.open(
      "",
      "google_oauth",
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );
    if (!popup) throw new Error("Popup blocked. Please allow popups for this site.");

    // ✅ Start waiting FIRST (this attaches the message listener synchronously)
    const waitForTokens = googleMut.mutateAsync(popup);

    // Now navigate the popup to the backend OAuth start
    popup.location.href = `${API_BASE}/api/auth/google`;

    // Wait for tokens (postMessage or fallback redirect)
    const res = await waitForTokens;

    // Sanity check without interceptors
    const at = localStorage.getItem("accessToken");
    const meResp = await fetch(`${API_BASE}/api/users/me`, {
      headers: { Authorization: at ? `Bearer ${at}` : "" },
    });
    if (!meResp.ok) {
      throw new Error(`/me failed with ${meResp.status}: ${await meResp.text()}`);
    }

    // Redirect
    router.replace(res?.user?.role === "admin" ? "/dashboard" : "/user");
  } catch (e: any) {
    console.error("[google] login error:", e);
    toast.error("Google login failed", { description: e?.message ?? "Unexpected error" });
  }
}


  return (
    <div className="min-h-[calc(100vh-4rem)] w-full grid place-items-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Welcome</CardTitle>
          <CardDescription>Login or create an account to continue.</CardDescription>
        </CardHeader>

        <CardContent>
          <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>

            {/* LOGIN */}
            <TabsContent value="login" className="mt-6 space-y-4">
              <form className="space-y-4" onSubmit={handleLogin}>
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="you@example.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="••••••••"
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    required
                  />
                </div>

                <Button className="w-full" type="submit" disabled={loginMut.isPending}>
                  {loginMut.isPending ? 'Logging in…' : 'Login'}
                </Button>
              </form>

              <div className="relative my-4">
                <Separator />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="bg-background px-2 text-xs text-muted-foreground">or</span>
                </div>
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={handleGoogle}
                disabled={googleMut.isPending}
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" className="mr-2">
                  <path d="M21.35 11.1h-9.18v2.96h5.26c-.23 1.5-1.7 4.4-5.26 4.4-3.17 0-5.76-2.62-5.76-5.86s2.59-5.86 5.76-5.86c1.81 0 3.02.77 3.71 1.43l2.53-2.45C16.87 4 15.02 3.2 12.17 3.2 6.97 3.2 2.8 7.37 2.8 12.6s4.17 9.4 9.37 9.4c5.41 0 8.97-3.8 8.97-9.16 0-.62-.07-1.08-.2-1.74z"></path>
                </svg>
                {googleMut.isPending ? 'Connecting…' : 'Continue with Google'}
              </Button>
            </TabsContent>

            {/* REGISTER */}
            <TabsContent value="register" className="mt-6">
              <div className="text-xs text-muted-foreground mb-4">
                New accounts default to <span className="font-medium">employee</span> role.
              </div>

              <form className="space-y-4" onSubmit={handleRegister}>
                <div className="space-y-2">
                  <Label htmlFor="reg-email">Email</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    placeholder="you@example.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-password">Password</Label>
                  <Input
                    id="reg-password"
                    type="password"
                    placeholder="min 6 characters"
                    value={regPass}
                    onChange={(e) => setRegPass(e.target.value)}
                    required
                  />
                </div>

                <Button className="w-full" type="submit" disabled={registerMut.isPending}>
                  {registerMut.isPending ? 'Creating account…' : 'Create account'}
                </Button>
              </form>

              {needsVerify && (
                <>
                  <Separator className="my-6" />
                  <div className="space-y-3">
                    <div className="text-sm font-medium">Verify your email</div>

                    <div className="grid gap-2">
                      <Label htmlFor="verify-email">Email</Label>
                      <Input
                        id="verify-email"
                        type="email"
                        value={verifyEmail}
                        onChange={(e) => setVerifyEmail(e.target.value)}
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="verify-code">6-digit code</Label>
                      <Input
                        id="verify-code"
                        placeholder="123456"
                        maxLength={6}
                        value={verifyCode}
                        onChange={(e) => setVerifyCode(e.target.value)}
                      />
                    </div>

                    <Button className="w-full" onClick={handleVerify} disabled={verifyMut.isPending}>
                      {verifyMut.isPending ? 'Verifying…' : 'Verify email'}
                    </Button>
                  </div>
                </>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>

        <CardFooter className="text-xs text-muted-foreground flex items-center justify-between">
          <span>
            API base: <span className="ml-1 font-mono">{API_BASE}</span>
          </span>
          {process.env.NODE_ENV !== 'production' && <span className="font-mono">dev</span>}
        </CardFooter>
      </Card>
    </div>
  );
}
