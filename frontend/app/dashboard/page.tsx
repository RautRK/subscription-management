// app/admin/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  Boxes,
  CreditCard,
  DollarSign,
  ImagePlus,
  ListChecks,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
  Pencil,
  Users2,
  LogOut,
  UserCircle2,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import {
  useProductsList,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  Product as ApiProduct,
} from "@/hooks/react-query/useProducts";

import { useMe, useLogout } from "@/hooks/react-query/useAuth";
import { toast } from "sonner";
import {
  useAdminPayments,
  useAdminSubscriptions,
  useAdminSetPaymentStatus,
  type AdminPayment,
  type AdminSubscription,
} from "@/hooks/react-query/useAdminBilling";

// ---------- Sidebar Item ----------
function SidebarItem({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: any;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
        active ? "bg-blue-600 text-white" : "hover:bg-muted text-muted-foreground"
      )}
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
    </button>
  );
}

// ---------- Product Create ----------
function CreateProductCard() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const createProduct = useCreateProduct();

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  }

  async function handleSubmit(formData: FormData) {
    try {
      setIsSubmitting(true);

      const fd = new FormData();
      fd.append("name", String(formData.get("name") || ""));
      fd.append("description", String(formData.get("description") || ""));
      fd.append("priceNpr", String(formData.get("priceNpr") || "0"));
      fd.append("billingInterval", String(formData.get("billingInterval") || "monthly"));
      const start = String(formData.get("subscriptionStart") || "");
      if (start) fd.append("subscriptionStart", start);
      if (imageFile) fd.append("image", imageFile);

      await createProduct.mutateAsync(fd);

      // reset
      setImageFile(null);
      setPreviewUrl(undefined);
      (document.getElementById("create-product-form") as HTMLFormElement)?.reset();
      toast.success("Product created");
    } catch (e: any) {
      toast.error(e?.message || "Failed to create product");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Plus className="h-5 w-5" />
          Add Product
        </CardTitle>
        <CardDescription>Create a new product with price, billing, subscription start date, and image.</CardDescription>
      </CardHeader>
      <CardContent>
        <form id="create-product-form" action={(formData) => handleSubmit(formData)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" placeholder="SaaS Nepal Plus" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="priceNpr">Price (NPR)</Label>
            <Input id="priceNpr" name="priceNpr" type="number" min={0} placeholder="999" required />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" placeholder="What does this plan include?" rows={3} />
          </div>

          <div className="space-y-2">
            <Label>Billing Interval</Label>
            <Select name="billingInterval" defaultValue="monthly">
              <SelectTrigger>
                <SelectValue placeholder="Select interval" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="subscriptionStart">Subscription Start Date</Label>
            <Input id="subscriptionStart" name="subscriptionStart" type="date" />
            <p className="text-xs text-muted-foreground">Like ChatGPT Plus: choose the start date for recurring billing.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="image">Product Image</Label>
            <Input id="image" name="image" type="file" accept="image/*" onChange={handleImageChange} />
            {previewUrl ? (
              <div className="mt-2 relative w-40 h-24 overflow-hidden rounded-md border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="preview" className="object-cover w-full h-full" />
              </div>
            ) : (
              <div className="mt-2 h-24 w-40 rounded-md border grid place-items-center text-xs text-muted-foreground">No image selected</div>
            )}
          </div>

          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" disabled={isSubmitting || createProduct.isPending} className="min-w-32">
              {isSubmitting || createProduct.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

// ---------- Product Edit Dialog ----------
function EditProductDialog({ product }: { product: ApiProduct }) {
  const [open, setOpen] = useState(false);
  const updateProduct = useUpdateProduct();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(product.imageUrl);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  }

  async function handleSubmit(formData: FormData) {
    try {
      const fd = new FormData();
      fd.append("name", String(formData.get("name") || product.name));
      fd.append("description", String(formData.get("description") || product.description || ""));
      fd.append("priceNpr", String(formData.get("priceNpr") || product.priceNpr));
      fd.append("billingInterval", String(formData.get("billingInterval") || product.billingInterval));
      const start = String(formData.get("subscriptionStart") || product.subscriptionStart || "");
      if (start) fd.append("subscriptionStart", start);
      if (imageFile) fd.append("image", imageFile);

      await updateProduct.mutateAsync({ id: product.id, form: fd });
      setOpen(false);
      toast.success("Product updated");
    } catch (e: any) {
      toast.error(e?.message || "Failed to update");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="inline-flex items-center gap-1">
        <Pencil className="h-3.5 w-3.5" /> Edit
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Product</DialogTitle>
          <DialogDescription>Update details and optionally replace the image.</DialogDescription>
        </DialogHeader>

        <form action={(fd) => handleSubmit(fd)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor={`name-${product.id}`}>Name</Label>
            <Input id={`name-${product.id}`} name="name" defaultValue={product.name} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`price-${product.id}`}>Price (NPR)</Label>
            <Input id={`price-${product.id}`} name="priceNpr" type="number" min={0} defaultValue={product.priceNpr} />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor={`desc-${product.id}`}>Description</Label>
            <Textarea id={`desc-${product.id}`} name="description" rows={3} defaultValue={product.description} />
          </div>

          <div className="space-y-2">
            <Label>Billing Interval</Label>
            <Select name="billingInterval" defaultValue={product.billingInterval}>
              <SelectTrigger>
                <SelectValue placeholder="Select interval" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`start-${product.id}`}>Subscription Start Date</Label>
            <Input id={`start-${product.id}`} name="subscriptionStart" type="date" defaultValue={product.subscriptionStart} />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`img-${product.id}`}>Replace Image</Label>
            <Input id={`img-${product.id}`} name="image" type="file" accept="image/*" onChange={handleImageChange} />
            {previewUrl ? (
              <div className="mt-2 relative w-40 h-24 overflow-hidden rounded-md border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="preview" className="object-cover w-full h-full" />
              </div>
            ) : (
              <div className="mt-2 h-24 w-40 rounded-md border grid place-items-center text-xs text-muted-foreground">No image</div>
            )}
          </div>

          <div className="md:col-span-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateProduct.isPending}>
              {updateProduct.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Product Delete ----------
function DeleteProductButton({ id }: { id: string }) {
  const del = useDeleteProduct();
  const [loading, setLoading] = useState(false);

  async function onDelete() {
    if (!confirm("Delete this product?")) return;
    try {
      setLoading(true);
      await del.mutateAsync(id);
      toast.success("Product deleted");
    } catch (e: any) {
      toast.error(e?.message || "Failed to delete");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      variant="destructive"
      size="sm"
      onClick={onDelete}
      disabled={loading || del.isPending}
      className="inline-flex items-center gap-1"
    >
      {loading || del.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
      Delete
    </Button>
  );
}

// ---------- Products Panel ----------
function ProductsPanel() {
  const { data: products = [], isLoading, isError, error } = useProductsList();

  if (isLoading) return <Card className="border-0 shadow-sm p-6">Loading products…</Card>;
  if (isError) return <Card className="border-0 shadow-sm p-6 text-red-600">Error: {(error as Error)?.message}</Card>;

  return (
    <div className="space-y-6">
      <CreateProductCard />

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl">Products</CardTitle>
          <CardDescription>All products from your API.</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="w-full">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Interval</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} className="h-10 w-10 rounded object-cover border" alt={p.name} />
                        ) : (
                          <div className="h-10 w-10 rounded bg-muted grid place-items-center border">
                            <ImagePlus className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )}
                        <div>
                          <div className="font-medium">{p.name}</div>
                          <div className="text-xs text-muted-foreground line-clamp-1">{p.description}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>Rs. {p.priceNpr.toLocaleString("en-NP")}</TableCell>
                    <TableCell>
                      <Badge variant={p.billingInterval === "monthly" ? "secondary" : "outline"}>{p.billingInterval}</Badge>
                    </TableCell>
                    <TableCell>{p.subscriptionStart || "—"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <EditProductDialog product={p} />
                        <DeleteProductButton id={p.id} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {products.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No products yet. Create your first product above.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

// ---------- Subscriptions Panel (REAL) ----------
function SubscriptionsPanel() {
  const { data: subs = [], isLoading, isError, error } = useAdminSubscriptions();

  if (isLoading) return <Card className="border-0 shadow-sm p-6">Loading subscriptions…</Card>;
  if (isError) return <Card className="border-0 shadow-sm p-6 text-red-600">Error: {(error as Error)?.message}</Card>;

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <Users2 className="h-5 w-5" />
          Subscriptions
        </CardTitle>
        <CardDescription>All users’ subscriptions.</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="w-full">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Start Date</TableHead>
                <TableHead>Renews</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subs.map((s: AdminSubscription) => (
                <TableRow key={s.id}>
                  <TableCell className="text-sm">{s.userEmail}</TableCell>
                  <TableCell>{s.productName}</TableCell>
                  <TableCell>
                    <Badge variant={s.plan === "monthly" ? "secondary" : "outline"}>{s.plan}</Badge>
                  </TableCell>
                  <TableCell>{new Date(s.startDate).toLocaleDateString()}</TableCell>
                  <TableCell>{new Date(s.renewsOn).toLocaleDateString()}</TableCell>
                  <TableCell>
                    {s.status === "active" && <Badge className="bg-green-600">active</Badge>}
                    {s.status === "canceled" && <Badge variant="destructive">canceled</Badge>}
                    {s.status === "past_due" && <Badge className="bg-yellow-500 hover:bg-yellow-500">past due</Badge>}
                  </TableCell>
                </TableRow>
              ))}
              {subs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    No subscriptions yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

// ---------- Payments Panel (REAL) ----------
function PaymentsPanel() {
  const { data: payments = [], isLoading, isError, error } = useAdminPayments();
  const setStatus = useAdminSetPaymentStatus();

  const [editId, setEditId] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<AdminPayment["status"]>("paid");

  const currentPayment = useMemo(
    () => payments.find((p) => p.id === editId),
    [editId, payments]
  );

  function openEdit(id: string, preset?: AdminPayment["status"]) {
    setEditId(id);
    setNewStatus(preset || "paid");
  }

  async function applyUpdate() {
    if (!editId) return;
    try {
      await setStatus.mutateAsync({ id: editId, status: newStatus });
      toast.success("Payment status updated");
    } catch (e: any) {
      toast.error(e?.message || "Failed to update payment");
    } finally {
      setEditId(null);
    }
  }

  if (isLoading) return <Card className="border-0 shadow-sm p-6">Loading payments…</Card>;
  if (isError) return <Card className="border-0 shadow-sm p-6 text-red-600">Error: {(error as Error)?.message}</Card>;

  return (
    <>
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Payments
          </CardTitle>
          <CardDescription>Verify, reconcile, and update payment statuses.</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="w-full">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>PID</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Verified</TableHead>
                  <TableHead>Ref ID</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-sm">{p.userEmail}</TableCell>
                    <TableCell>{p.productName}</TableCell>
                    <TableCell className="font-mono text-xs">{p.pid}</TableCell>
                    <TableCell>Rs. {Number(p.tAmt ?? p.amt).toLocaleString("en-NP")}</TableCell>
                    <TableCell>
                      {p.status === "paid" && <Badge className="bg-green-600">paid</Badge>}
                      {p.status === "failed" && <Badge variant="destructive">failed</Badge>}
                      {p.status === "pending" && <Badge className="bg-yellow-500 hover:bg-yellow-500">pending</Badge>}
                    </TableCell>
                    <TableCell>
                      {p.verified ? (
                        <span className="inline-flex items-center gap-1 text-green-600"><CheckCircle2 className="h-4 w-4" /> yes</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-muted-foreground"><XCircle className="h-4 w-4" /> no</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{p.refId || "—"}</TableCell>
                    <TableCell>{new Date(p.createdAt).toLocaleString()}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {p.status !== "paid" && <Button size="sm" onClick={() => openEdit(p.id, "paid")}>Mark as Paid</Button>}
                        {p.status !== "failed" && <Button variant="outline" size="sm" onClick={() => openEdit(p.id, "failed")}>Mark Failed</Button>}
                        {p.status !== "pending" && <Button variant="secondary" size="sm" onClick={() => openEdit(p.id, "pending")}>Set Pending</Button>}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {payments.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground">
                      No payments yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog open={!!editId} onOpenChange={() => setEditId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Payment Status</DialogTitle>
            <DialogDescription>
              Choose a new status for <span className="font-medium">{currentPayment?.userEmail}</span>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={newStatus} onValueChange={(v: AdminPayment["status"]) => setNewStatus(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditId(null)}>
              Cancel
            </Button>
            <Button onClick={applyUpdate} disabled={setStatus.isPending}>
              {setStatus.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------- Profile Panel ----------
function ProfilePanel() {
  const { data: me, isLoading } = useMe();

  if (isLoading) return <Card className="border-0 shadow-sm p-6">Loading profile…</Card>;
  if (!me) return <Card className="border-0 shadow-sm p-6">No profile</Card>;

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <UserCircle2 className="h-5 w-5" />
          Profile
        </CardTitle>
        <CardDescription>Account details</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-muted grid place-items-center">
            <UserCircle2 className="h-6 w-6 text-muted-foreground" />
          </div>
          <div>
            <div className="font-semibold">{me.email}</div>
            <div className="text-xs text-muted-foreground">Role: {me.role}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs">Email</Label>
            <div className="mt-1 font-medium">{me.email}</div>
          </div>
          <div>
            <Label className="text-xs">Role</Label>
            <div className="mt-1">
              <Badge variant="secondary">{me.role}</Badge>
            </div>
          </div>
          <div>
            <Label className="text-xs">Verified</Label>
            <div className="mt-1">{me.isVerified ? "Yes" : "No"}</div>
          </div>
          <div>
            <Label className="text-xs">User ID</Label>
            <div className="mt-1 font-mono text-xs">{me.id}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------- Main Admin Dashboard ----------
export default function AdminDashboard() {
  const router = useRouter();
  const [active, setActive] = useState<"profile" | "products" | "subscriptions" | "payments">("products");

  const { data: me, isLoading: meLoading } = useMe();
  const logoutMut = useLogout();

  // Role guard: only allow admin/superadmin
  useEffect(() => {
    if (meLoading) return;
    if (!me) return;
    if (me.role !== "admin" && me.role !== "superadmin") {
      toast.error("Access denied");
      router.replace("/");
    }
  }, [me, meLoading, router]);

  async function handleLogout() {
    try {
      await logoutMut.mutateAsync();
      toast.success("Logged out");
    } catch {
      // ignore
    } finally {
      router.replace("/");
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Top bar */}
      <div className="border-b bg-white/70 backdrop-blur supports-[backdrop-filter]:bg-white/50">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-600" />
            <span className="font-semibold">Admin</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <ListChecks className="h-4 w-4" /> Manage products, subscriptions & payments
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              disabled={logoutMut.isPending}
              className="inline-flex items-center gap-1"
            >
              {logoutMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
              Logout
            </Button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="container mx-auto px-4 py-6 grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6">
        {/* Sidebar */}
        <aside className="md:sticky md:top-6 h-max">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Profile</CardTitle>
              <CardDescription>Your account</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* mini profile */}
              <div className="flex items-center gap-3 rounded-lg border p-3">
                <div className="h-10 w-10 rounded-full bg-muted grid place-items-center">
                  <UserCircle2 className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{me?.email || "—"}</div>
                  <div className="text-xs text-muted-foreground">Role: {me?.role || "—"}</div>
                </div>
              </div>

              <div className="space-y-2">
                <SidebarItem icon={UserCircle2} label="Profile" active={active === "profile"} onClick={() => setActive("profile")} />
                <SidebarItem icon={Boxes} label="Products" active={active === "products"} onClick={() => setActive("products")} />
                <SidebarItem icon={Users2} label="Subscriptions" active={active === "subscriptions"} onClick={() => setActive("subscriptions")} />
                <SidebarItem icon={DollarSign} label="Payments" active={active === "payments"} onClick={() => setActive("payments")} />
              </div>

              <Button
                variant="secondary"
                className="w-full inline-flex items-center gap-2"
                onClick={handleLogout}
                disabled={logoutMut.isPending}
              >
                {logoutMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
                Logout
              </Button>
            </CardContent>
          </Card>
        </aside>

        {/* Content */}
        <section className="space-y-6">
          {active === "profile" && <ProfilePanel />}
          {active === "products" && <ProductsPanel />}
          {active === "subscriptions" && <SubscriptionsPanel />}
          {active === "payments" && <PaymentsPanel />}
        </section>
      </div>
    </div>
  );
}
