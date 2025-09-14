import { Product } from "../models/Product.js";

export async function createProductService(payload) {
  const product = await Product.create(payload);
  return product;
}

export async function getProductsService() {
  return Product.find().sort({ createdAt: -1 });
}

export async function getProductByIdService(id) {
  return Product.findById(id);
}

export async function updateProductService(id, updates) {
  const product = await Product.findByIdAndUpdate(id, updates, { new: true });
  return product;
}

export async function deleteProductService(id) {
  const product = await Product.findByIdAndDelete(id);
  return product;
}
