import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {api} from "../api/axios";

export type NotificationItem = {
  _id: string;
  userId: string;
  type: "payment" | "subscription" | "reminder";
  title: string;
  body: string;
  read?: boolean;
  createdAt: string;
  updatedAt: string;
};

const KEYS = {
  all: ["notifications"] as const,
};

export function useNotificationsList() {
  return useQuery({
    queryKey: KEYS.all,
    queryFn: async () => {
      const { data } = await api.get<NotificationItem[]>("/notifications");
      return data;
    },
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/notifications/mark-all-read");
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.all });
    },
  });
}
