// hooks/react-query/useAdminBilling.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/axios";

// ---------- Types that mirror your backend ----------
// Payment model (from your backend Payment schema)
export type AdminPayment = {
  id: string;                    // _id
  userId: string;
  userEmail: string;
  productId: string;
  productName: string;
  pid: string;                   // esewa transaction uuid
  amt: number;                   // product amount (base)
  txAmt: number;                 // tax
  psc: number;                   // service charge
  pdc: number;                   // delivery charge
  tAmt: number;                  // total amount
  status: "paid" | "failed" | "pending";
  verified: boolean;
  refId?: string;
  createdAt: string;             // ISO
};

type AdminPaymentDto = Omit<AdminPayment, "id"> & { _id: string };

// Subscription model (from your backend Subscription schema)
export type AdminSubscription = {
  id: string;                    // _id
  userId: string;
  userEmail: string;
  productId: string;
  productName: string;
  plan: "monthly" | "yearly";
  startDate: string;             // ISO
  renewsOn: string;              // ISO
  status: "active" | "canceled" | "past_due";
  paymentId?: string;
};

type AdminSubscriptionDto = Omit<AdminSubscription, "id"> & { _id: string };

// ---------- Mappers ----------
const toPayment = (d: AdminPaymentDto): AdminPayment => ({
  id: d._id,
  userId: d.userId as any,
  userEmail: d.userEmail,
  productId: d.productId as any,
  productName: d.productName,
  pid: d.pid,
  amt: d.amt,
  txAmt: d.txAmt ?? 0,
  psc: d.psc ?? 0,
  pdc: d.pdc ?? 0,
  tAmt: d.tAmt ?? d.amt,
  status: d.status,
  verified: !!d.verified,
  refId: d.refId,
  createdAt: d.createdAt as any,
});

const toSubscription = (d: AdminSubscriptionDto): AdminSubscription => ({
  id: d._id,
  userId: d.userId as any,
  userEmail: d.userEmail,
  productId: d.productId as any,
  productName: d.productName,
  plan: d.plan,
  startDate: d.startDate as any,
  renewsOn: d.renewsOn as any,
  status: d.status,
  paymentId: d.paymentId as any,
});

// ---------- Queries & Mutations ----------

// GET /api/payments/admin/list
export function useAdminPayments() {
  return useQuery({
    queryKey: ["admin-payments"],
    queryFn: async (): Promise<AdminPayment[]> => {
      const { data } = await api.get("/api/payments/admin/list");
      const list: AdminPaymentDto[] = data || [];
      return list.map(toPayment);
    },
    staleTime: 30_000,
  });
}

// GET /api/payments/admin/subscriptions
export function useAdminSubscriptions() {
  return useQuery({
    queryKey: ["admin-subscriptions"],
    queryFn: async (): Promise<AdminSubscription[]> => {
      const { data } = await api.get("/api/payments/admin/subscriptions");
      const list: AdminSubscriptionDto[] = data || [];
      return list.map(toSubscription);
    },
    staleTime: 30_000,
  });
}

// PATCH /api/payments/:id/status { status }
export function useAdminSetPaymentStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: AdminPayment["status"] }) => {
      const { data } = await api.patch(`/api/payments/${id}/status`, { status });
      return data as AdminPaymentDto;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
      qc.invalidateQueries({ queryKey: ["admin-subscriptions"] }); // if you auto-create subs on paid
    },
  });
}
