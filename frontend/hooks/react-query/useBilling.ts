import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "../api/axios";

/* ----------------------------- Types (UI) ----------------------------- */

export type Subscription = {
  id: string;                 // mapped from _id
  userId: string;
  userEmail: string;
  productId: string;
  productName: string;
  plan: "monthly" | "yearly";
  startDate: string;          // ISO
  renewsOn: string;           // ISO
  status: "active" | "canceled" | "past_due";
  paymentId?: string;
};

type SubscriptionDto = Omit<Subscription, "id"> & { _id: string };

/* --------------------------- DTO -> UI mapper ------------------------- */

const toSub = (d: SubscriptionDto): Subscription => ({
  id: d._id,
  userId: d.userId,
  userEmail: d.userEmail,
  productId: d.productId,
  productName: d.productName,
  plan: d.plan,
  startDate: d.startDate,
  renewsOn: d.renewsOn,
  status: d.status,
  paymentId: (d as any).paymentId,
});

/* ------------------------------- Hooks -------------------------------- */

/**
 * Start eSewa checkout for a product (only "user" role allowed by backend)
 * Backend:
 *   POST /api/payments/esewa/initiate  { productId }
 * Returns:
 *   { pid, product: { id, name }, redirectUrl }
 *
 * After calling this, redirect:
 *   const res = await initiateEsewa.mutateAsync({ productId });
 *   window.location.href = res.redirectUrl;
 */
export function useInitiateEsewa() {
  return useMutation({
    mutationFn: async ({ productId }: { productId: string }) => {
      const { data } = await api.post("/api/payments/esewa/initiate", { productId });
      return data as { pid: string; product: { id: string; name: string }; redirectUrl: string };
    },
  });
}

/**
 * Start Khalti checkout for a product (only "user" role allowed by backend)
 * Backend:
 *   POST /api/payments/khalti/initiate  { productId }
 * Returns:
 *   { pid, pidx, product: { id, name }, paymentUrl }
 *
 * After calling this, redirect:
 *   const res = await initiateKhalti.mutateAsync({ productId });
 *   window.location.href = res.paymentUrl;
 */
export function useInitiateKhalti() {
  return useMutation({
    mutationFn: async ({ productId }: { productId: string }) => {
      const { data } = await api.post("/api/payments/khalti/initiate", { productId });
      return data as {
        pid: string;
        pidx: string;
        product: { id: string; name: string };
        paymentUrl: string;
      };
    },
  });
}

/**
 * Get the logged-in user's subscriptions
 * Backend:
 *   GET /api/subscriptions/mine   -> returns SubscriptionDto[]
 */
export function useMySubscriptions() {
  return useQuery({
    queryKey: ["my-subscriptions"],
    queryFn: async (): Promise<Subscription[]> => {
      const { data } = await api.get("/api/subscriptions/mine");
      const list: SubscriptionDto[] = data || [];
      return list.map(toSub);
    },
    staleTime: 60_000,
  });
}
