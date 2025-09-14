'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';

import { cn } from '@/lib/utils';
import { getSocket } from '@/lib/socket';

import { useLogout, useMe } from '@/hooks/react-query/useAuth';
import { useProductsList, type Product } from '@/hooks/react-query/useProducts';
import {
  useInitiateEsewa,
  useInitiateKhalti,
  useMySubscriptions,
  type Subscription as APISub,
} from '@/hooks/react-query/useBilling';
import { useRemindersList, useCreateReminder, type Reminder as APIReminder } from '@/hooks/react-query/useReminders';
import { useNotificationsList, useMarkAllNotificationsRead, type NotificationItem as APINotification } from '@/hooks/react-query/useNotifications';

import {
  Bell,
  Boxes,
  CalendarDays,
  ListChecks,
  LogOut,
  ShoppingCart,
  Timer,
  Zap,
  User as UserIcon,
  Image as ImageIcon,
} from 'lucide-react';

/* -------------------------------- UI Helpers ------------------------------- */

function SidebarItem({
  label,
  icon: Icon,
  active,
  onClick,
}: {
  label: string;
  icon: any;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition',
        active ? 'bg-blue-600 text-white' : 'hover:bg-muted text-muted-foreground'
      )}
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
    </button>
  );
}

/* ------------------------------ Purchase Dialog ---------------------------- */

function PurchaseDialog({
  open,
  onOpenChange,
  product,
  gateway,
  setGateway,
  onStartCheckout,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  product: Product | null;
  gateway: 'esewa' | 'khalti';
  setGateway: (g: 'esewa' | 'khalti') => void;
  onStartCheckout: (productId: string, gateway: 'esewa' | 'khalti') => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Checkout</DialogTitle>
          <DialogDescription>
            You’re about to purchase <span className="font-medium">{product?.name}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label>Pay via</Label>
            <Select value={gateway} onValueChange={(v: 'esewa' | 'khalti') => setGateway(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Choose gateway" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="esewa">eSewa</SelectItem>
                <SelectItem value="khalti">Khalti</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border p-3 text-sm text-muted-foreground">
            {gateway === 'esewa'
              ? 'You’ll be redirected to eSewa to complete the payment. We will verify the payment and activate your subscription automatically.'
              : 'You’ll be redirected to Khalti to complete the payment. We will verify with lookup after return and activate your subscription automatically.'}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => product && onStartCheckout(product.id, gateway)}>
            Pay Rs. {product?.priceNpr.toLocaleString('en-NP')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------- Reminders Panel (server) ------------------------ */

function RemindersPanel({
  reminders,
  products,
  onCreate,
  creating,
}: {
  reminders: APIReminder[];
  products: Product[];
  onCreate: (data: { title: string; date: string; notes?: string; productId?: string }) => void;
  creating: boolean;
}) {
  function handleSubmit(formData: FormData) {
    const title = String(formData.get('title') || '');
    const dateLocal = String(formData.get('date') || '');
    const notes = String(formData.get('notes') || '');
    const productIdRaw = String(formData.get('productId') || 'none');
    const productId = productIdRaw === 'none' ? undefined : productIdRaw;

    if (!title || !dateLocal) return;
    const iso = new Date(dateLocal).toISOString();
    onCreate({ title, date: iso, notes, productId });
  }

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Timer className="h-5 w-5" />
            Set Reminder
          </CardTitle>
          <CardDescription>Get reminded for renewals or upcoming purchases.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" placeholder="Renew plan" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date & Time</Label>
              <Input id="date" name="date" type="datetime-local" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="productId">Product (optional)</Label>
              <Select name="productId" defaultValue="none">
                <SelectTrigger>
                  <SelectValue placeholder="Link to a product" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" placeholder="Anything else…" rows={3} />
            </div>
            <div className="md:col-span-2 flex justify-end">
              <Button type="submit" disabled={creating}>{creating ? "Saving..." : "Save Reminder"}</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Your Reminders</CardTitle>
          <CardDescription>Upcoming reminders you created.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reminders.map((r) => (
                <TableRow key={r._id}>
                  <TableCell className="font-medium">{r.title}</TableCell>
                  <TableCell>{new Date(r.date).toLocaleString()}</TableCell>
                  <TableCell>
                    {r.status === "pending" && <Badge className="bg-yellow-500 hover:bg-yellow-500">pending</Badge>}
                    {r.status === "sent" && <Badge className="bg-green-600">sent</Badge>}
                    {r.status === "canceled" && <Badge variant="destructive">canceled</Badge>}
                  </TableCell>
                  <TableCell>
                    {(() => {
                      const prod = products.find((p) => p.id === r.productId);
                      return prod?.name || '—';
                    })()}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{r.notes || '—'}</TableCell>
                </TableRow>
              ))}
              {reminders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No reminders yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

/* ---------------------------- Browse Products ---------------------------- */

function BrowseProductsPanel({
  products,
  loading,
  error,
  onBuy,
}: {
  products: Product[];
  loading: boolean;
  error: boolean;
  onBuy: (p: Product) => void;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="border-0 shadow-sm">
            <CardHeader>
              <div className="h-40 w-full bg-gray-100 rounded-md animate-pulse mb-3" />
              <div className="h-5 w-2/3 bg-gray-100 rounded animate-pulse" />
              <div className="h-4 w-1/2 bg-gray-100 rounded animate-pulse mt-2" />
            </CardHeader>
            <CardContent>
              <div className="h-6 w-24 bg-gray-100 rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Couldn’t load products</CardTitle>
          <CardDescription>Try again in a moment.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!products.length) {
    return (
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>No products yet</CardTitle>
          <CardDescription>Products you add in the admin will appear here.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {products.map((p) => (
        <Card key={p.id} className="border-0 shadow-sm">
          <CardHeader>
            {p.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.imageUrl}
                alt={p.name}
                className="h-40 w-full object-cover rounded-md mb-3"
              />
            ) : (
              <div className="h-40 w-full rounded-md bg-muted/60 grid place-items-center mb-3">
                <ImageIcon className="h-6 w-6 text-muted-foreground" />
              </div>
            )}
            <CardTitle className="flex items-center justify-between">
              <span>{p.name}</span>
              <Badge variant={p.billingInterval === 'monthly' ? 'secondary' : 'outline'}>
                {p.billingInterval}
              </Badge>
            </CardTitle>
            {p.description && <CardDescription>{p.description}</CardDescription>}
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="text-2xl font-semibold">Rs. {p.priceNpr.toLocaleString('en-NP')}</div>
            <Button onClick={() => onBuy(p)} className="inline-flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Buy
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/* -------------------------- My Subscriptions Panel ------------------------- */

function MySubscriptionsPanel({
  subs,
  isLoading,
}: {
  subs: APISub[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return <Card className="border-0 shadow-sm p-6">Loading your subscriptions…</Card>;
  }

  if (!subs.length) {
    return (
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">My Subscriptions</CardTitle>
          <CardDescription>No active subscriptions yet.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <ListChecks className="h-5 w-5" />
          My Subscriptions
        </CardTitle>
        <CardDescription>Your active and past subscriptions.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Start</TableHead>
              <TableHead>Renews</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {subs.map((s: any) => {
              const name = s.productName ?? s.planName ?? s.plan ?? s.productId ?? '—';
              const plan = s.plan ?? s.billingInterval ?? 'monthly';
              const start = s.startDate ?? s.startedAt ?? s.createdAt ?? null;
              const renews = s.renewsOn ?? s.currentPeriodEnd ?? s.expiresAt ?? s.renewalDate ?? null;
              const status = s.status ?? 'active';

              return (
                <TableRow key={s.id ?? s._id ?? s.subscriptionId ?? `${name}-${start ?? Math.random()}`}>
                  <TableCell className="font-medium">{name}</TableCell>
                  <TableCell>
                    <Badge variant={plan === 'monthly' ? 'secondary' : 'outline'}>{plan}</Badge>
                  </TableCell>
                  <TableCell>{start ? new Date(start).toLocaleDateString() : '—'}</TableCell>
                  <TableCell>{renews ? new Date(renews).toLocaleDateString() : '—'}</TableCell>
                  <TableCell>
                    {status === 'active' && <Badge className="bg-green-600">active</Badge>}
                    {status === 'canceled' && <Badge variant="destructive">canceled</Badge>}
                    {status === 'past_due' && <Badge className="bg-yellow-500 hover:bg-yellow-500">past due</Badge>}
                    {!['active', 'canceled', 'past_due'].includes(status) && <Badge variant="secondary">{status}</Badge>}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

/* ---------------------------- Notification Sheet --------------------------- */

function NotificationSidebar({
  items,
  markAllRead,
}: {
  items: APINotification[];
  markAllRead: () => void;
}) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {items.some((i) => !i.read) && <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-red-500" />}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-96">
        <SheetHeader><SheetTitle>Notifications</SheetTitle></SheetHeader>
        <div className="mt-4 flex justify-end">
          <Button variant="outline" size="sm" onClick={markAllRead}>Mark all read</Button>
        </div>
        <Separator className="my-2" />
        <ScrollArea className="h-[80vh] pr-2">
          <div className="space-y-3">
            {items.map((n) => (
              <Card key={n._id} className={cn('border-0', !n.read && 'ring-1 ring-blue-200')}>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm">{n.title}</CardTitle>
                  <CardDescription className="text-xs">{new Date(n.createdAt).toLocaleString()}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0 text-sm text-muted-foreground">{n.body}</CardContent>
              </Card>
            ))}
            {items.length === 0 && <Card className="border-0 shadow-none text-sm text-muted-foreground p-4">No notifications yet.</Card>}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

/* ------------------------------- Main Page -------------------------------- */

export default function UserDashboard() {
  const router = useRouter();
  const qc = useQueryClient();

  // Auth
  const { data: me, isLoading: meLoading, isError: meError } = useMe(true);
  const logoutMut = useLogout();

  // Products
  const { data: products = [], isLoading: productsLoading, isError: productsError } = useProductsList();

  // Subscriptions
  const { data: mySubs = [], isLoading: subsLoading } = useMySubscriptions();

  // Reminders (server)
  const { data: reminders = [], isLoading: remindersLoading } = useRemindersList();
  const createReminder = useCreateReminder();

  // Notifications (server)
  const { data: notifications = [], isLoading: notifsLoading } = useNotificationsList();
  const markAllReadMut = useMarkAllNotificationsRead();

  // Payments
  const esewaMut = useInitiateEsewa();
  const khaltiMut = useInitiateKhalti();

  // UI state
  const [active, setActive] = useState<'browse' | 'subscriptions' | 'reminders'>('browse');
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [gateway, setGateway] = useState<'esewa' | 'khalti'>('esewa');

  async function onLogout() {
    try { await logoutMut.mutateAsync(); } finally { router.replace('/auth'); }
  }

  async function startCheckout(productId: string, gw: 'esewa' | 'khalti') {
    try {
      if (gw === 'esewa') {
        const res = await esewaMut.mutateAsync({ productId });
        if (res?.redirectUrl) window.location.href = res.redirectUrl;
        else toast.error('Unable to start eSewa payment.');
      } else {
        const res = await khaltiMut.mutateAsync({ productId });
        if (res?.paymentUrl) window.location.href = res.paymentUrl;
        else toast.error('Unable to start Khalti payment.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to start payment');
    }
  }

  // Realtime events
  useEffect(() => {
    if (!me?.id) return;
    const s = getSocket();
    s.emit("auth:join", { userId: me.id });

    s.on("notification:new", (n: APINotification) => {
      qc.setQueryData<APINotification[]>(["notifications"], (prev = []) => [n, ...prev]);
    });

    s.on("reminder:updated", (payload: Partial<APIReminder> & { _id: string }) => {
      qc.setQueryData<APIReminder[]>(["reminders"], (prev = []) =>
        prev.map((r) => (r._id === payload._id ? { ...r, ...payload } as APIReminder : r))
      );
    });

    return () => {
      s.off("notification:new");
      s.off("reminder:updated");
    };
  }, [me?.id, qc]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  function markAllRead() {
    markAllReadMut.mutate(undefined, {
      onError: () => toast.error("Failed to mark as read"),
    });
  }

  // Gates
  if (meLoading) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="space-y-2 text-center">
          <div className="h-6 w-40 bg-gray-200 rounded animate-pulse" />
          <div className="h-4 w-64 bg-gray-100 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (meError || !me) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Not signed in</CardTitle>
            <CardDescription>Please log in to access your dashboard.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" onClick={() => router.replace('/auth')}>Go to Login</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main App
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Top bar */}
      <div className="border-b bg-white/70 backdrop-blur supports-[backdrop-filter]:bg-white/50">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-blue-600" />
            <span className="font-semibold">User Dashboard</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
              <UserIcon className="h-4 w-4" />
              <span className="font-medium">{me.email}</span>
              <Badge variant="secondary">{me.role}</Badge>
            </div>
            <NotificationSidebar items={notifications} markAllRead={markAllRead} />
            {unreadCount > 0 && <Badge variant="secondary">{unreadCount}</Badge>}
            <Button variant="outline" size="sm" onClick={onLogout} disabled={logoutMut.isPending} className="inline-flex items-center gap-1">
              <LogOut className="h-4 w-4" />{logoutMut.isPending ? 'Logging out…' : 'Logout'}
            </Button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="container mx-auto px-4 py-6 grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
        {/* Sidebar */}
        <aside className="md:sticky md:top-6 h-max">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Navigation</CardTitle>
              <CardDescription>Shop, manage & remember.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <SidebarItem icon={Boxes} label="Browse Products" active={active === 'browse'} onClick={() => setActive('browse')} />
              <SidebarItem icon={ListChecks} label="My Subscriptions" active={active === 'subscriptions'} onClick={() => setActive('subscriptions')} />
              <SidebarItem icon={CalendarDays} label="Reminders" active={active === 'reminders'} onClick={() => setActive('reminders')} />
            </CardContent>
          </Card>
        </aside>

        {/* Content */}
        <section className="space-y-6">
          {active === 'browse' && (
            <BrowseProductsPanel
              products={products}
              loading={productsLoading}
              error={productsError}
              onBuy={(p) => { setSelectedProduct(p); setPurchaseOpen(true); }}
            />
          )}

          {active === 'subscriptions' && (
            <MySubscriptionsPanel subs={mySubs} isLoading={subsLoading} />
          )}

          {active === 'reminders' && (
            <RemindersPanel
              reminders={reminders}
              products={products}
              creating={createReminder.isPending}
              onCreate={(payload) => {
                createReminder.mutate(payload, {
                  onSuccess: () => toast.success("Reminder saved"),
                  onError: (e: any) => toast.error(e?.message || "Failed to save reminder"),
                });
              }}
            />
          )}
        </section>
      </div>

      {/* Purchase dialog */}
      <PurchaseDialog
        open={purchaseOpen}
        onOpenChange={setPurchaseOpen}
        product={selectedProduct}
        gateway={gateway}
        setGateway={setGateway}
        onStartCheckout={startCheckout}
      />
    </div>
  );
}
