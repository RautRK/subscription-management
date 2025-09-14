'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { tokenStore } from '@/hooks/api/axios'; // adjust path

export default function OAuthFinish() {
  const router = useRouter();

  useEffect(() => {
    try {
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const raw = hash.get('data');
      const data = raw ? JSON.parse(decodeURIComponent(raw)) : null;

      if (!data?.accessToken) {
        router.replace('/auth?error=missing_tokens');
        return;
      }

      // save tokens
      tokenStore.set(data.accessToken, data.refreshToken);

      // optional: notify opener
      try {
        if (window.opener && window.opener.postMessage) {
          window.opener.postMessage(
            { type: 'google-auth-success', data },
            window.location.origin // http://localhost:3000
          );
        }
      } catch {}

      // close if popup; otherwise navigate
      setTimeout(() => {
        try { window.close(); } catch {}
        router.replace(data?.user?.role === 'admin' ? '/dashboard' : '/user');
      }, 150);
    } catch {
      router.replace('/auth?error=bad_payload');
    }
  }, [router]);

  return null;
}
