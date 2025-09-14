'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle } from 'lucide-react';

export default function PaymentFailedPage() {
  const sp = useSearchParams();
  const pid = sp.get('pid') || '';
  const reason = sp.get('reason') || '';

  return (
    <div className="min-h-[70vh] grid place-items-center p-6">
      <Card className="max-w-lg w-full border-0 shadow-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 h-12 w-12 rounded-full bg-red-50 grid place-items-center">
            <AlertTriangle className="h-7 w-7 text-red-600" />
          </div>
          <CardTitle>Payment Failed</CardTitle>
          <CardDescription>We couldn’t verify your payment.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {pid && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Order ID (pid)</span>
              <span className="font-mono">{pid}</span>
            </div>
          )}
          {reason && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Reason</span>
              <span className="font-mono">{reason}</span>
            </div>
          )}
          <div className="pt-2 flex items-center justify-between">
            <Badge variant="destructive">eSewa</Badge>
            <div className="space-x-2">
              <Link href="/dashboard">
                <Button variant="secondary">Back to Dashboard</Button>
              </Link>
              <Link href="/">
                <Button variant="outline">Home</Button>
              </Link>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            If you saw a success screen in your wallet but ended up here, the admin can manually review and update
            your payment. Please contact support with your Order ID.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
