import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {api} from "../api/axios";

export type Reminder = {
  _id: string;               // backend id
  userId: string;
  title: string;
  date: string;              // ISO
  notes?: string;
  productId?: string;
  status: "pending" | "sent" | "canceled";
  createdAt: string;
  updatedAt: string;
};

export type CreateReminderInput = {
  title: string;
  date: string;        // ISO string
  notes?: string;
  productId?: string;
};

const KEYS = {
  all: ["reminders"] as const,
};

export function useRemindersList() {
  return useQuery({
    queryKey: KEYS.all,
    queryFn: async () => {
      const { data } = await api.get<Reminder[]>("/reminders");
      // Sort newest first (or by date asc if you prefer)
      return data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    },
  });
}

export function useCreateReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateReminderInput) => {
      const { data } = await api.post<Reminder>("/reminders", payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.all });
    },
  });
}

export function useCancelReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post(`/reminders/${id}/cancel`);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.all });
    },
  });
}

export function useDeleteReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete(`/reminders/${id}`);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.all });
    },
  });
}
