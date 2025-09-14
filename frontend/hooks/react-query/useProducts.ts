// lib/react-query/useProducts.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "../api/axios"

// ---- Server DTO (from Express/Mongoose)
type ProductDto = {
  _id: string
  name: string
  description?: string
  priceNpr: number
  billingInterval: "monthly" | "yearly"
  subscriptionStart?: string
  imageUrl?: string
}

// ---- UI model you used in the page
export type Product = {
  id: string
  name: string
  description?: string
  priceNpr: number
  billingInterval: "monthly" | "yearly"
  subscriptionStart?: string
  imageUrl?: string
}

const toProduct = (d: ProductDto): Product => ({
  id: d._id,
  name: d.name,
  description: d.description,
  priceNpr: d.priceNpr,
  billingInterval: d.billingInterval,
  subscriptionStart: d.subscriptionStart?.slice(0, 10),
  imageUrl: d.imageUrl,
})

export function useProductsList() {
  return useQuery({
    queryKey: ["products"],
    queryFn: async (): Promise<Product[]> => {
      const res = await api.get("/api/products")
      const list: ProductDto[] = res.data || []
      return list.map(toProduct)
    },
  })
}

export function useCreateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (form: FormData): Promise<Product> => {
      // IMPORTANT: don't set Content-Type manually; let Axios set multipart boundary
      const res = await api.post("/api/products", form)
      return toProduct(res.data)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] })
    },
  })
}

export function useUpdateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, form }: { id: string; form: FormData }): Promise<Product> => {
      const res = await api.patch(`/api/products/${id}`, form)
      return toProduct(res.data)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] })
    },
  })
}

export function useDeleteProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/products/${id}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] })
    },
  })
}
