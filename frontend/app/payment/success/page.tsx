'use client';

import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2 } from 'lucide-react';

export default function PaymentSuccessPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const pid = sp.get('pid') || '';
  const refId = sp.get('refId') || '';

  // Optional: you could refetch /api/me or /api/subscriptions here if needed.

  useEffect(() => {
    // You can prefetch dashboard
    router.prefetch('/dashboard');
  }, [router]);

  return (
    <div className="min-h-[70vh] grid place-items-center p-6">
      <Card className="max-w-lg w-full border-0 shadow-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 h-12 w-12 rounded-full bg-green-50 grid place-items-center">
            <CheckCircle2 className="h-7 w-7 text-green-600" />
          </div>
          <CardTitle>Payment Successful</CardTitle>
          <CardDescription>Thank you! Your payment has been verified.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Order ID (pid)</span>
            <span className="font-mono">{pid || '—'}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Reference ID</span>
            <span className="font-mono">{refId || '—'}</span>
          </div>
          <div className="pt-2 flex items-center justify-between">
            <div className="space-x-2">
              <Link href="/user">
                <Button>Go to Dashboard</Button>
              </Link>
              <Link href="/">
                <Button variant="outline">Home</Button>
              </Link>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Your subscription was created. If you don’t see it in your dashboard, refresh the page.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
