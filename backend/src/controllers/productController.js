import {
  createProductService,
  getProductsService,
  getProductByIdService,
  updateProductService,
  deleteProductService,
} from "../services/productService.js";

const buildImageUrl = (req, filePath) => {
  if (!filePath) return undefined;
  const base = process.env.BASE_URL || `${req.protocol}://${req.get("host")}`;
  const normalized = filePath.replace(/\\/g, "/"); // windows safe
  // filePath is like "uploads/filename.jpg"
  return `${base}/${normalized}`;
};

export async function createProduct(req, res) {
  try {
    const {
      name,
      description = "",
      priceNpr,
      billingInterval = "monthly",
      subscriptionStart,
    } = req.body;

    if (!name || !priceNpr || !billingInterval) {
      return res.status(400).json({ message: "name, priceNpr, billingInterval are required." });
    }

    if (!["monthly", "yearly"].includes(billingInterval)) {
      return res.status(400).json({ message: "billingInterval must be 'monthly' or 'yearly'." });
    }

    const payload = {
      name,
      description,
      priceNpr: Number(priceNpr),
      billingInterval,
      subscriptionStart: subscriptionStart ? new Date(subscriptionStart) : undefined,
    };

    if (req.file) {
      payload.imageUrl = buildImageUrl(req, `uploads/${req.file.filename}`);
    }

    const created = await createProductService(payload);
    return res.status(201).json(created);
  } catch (err) {
    console.error("createProduct:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getProducts(_req, res) {
  try {
    const list = await getProductsService();
    return res.json(list);
  } catch (err) {
    console.error("getProducts:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getProductById(req, res) {
  try {
    const { id } = req.params;
    const product = await getProductByIdService(id);
    if (!product) return res.status(404).json({ message: "Not found" });
    return res.json(product);
  } catch (err) {
    console.error("getProductById:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function updateProduct(req, res) {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      priceNpr,
      billingInterval,
      subscriptionStart,
    } = req.body;

    const updates = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (priceNpr !== undefined) updates.priceNpr = Number(priceNpr);
    if (billingInterval !== undefined) {
      if (!["monthly", "yearly"].includes(billingInterval)) {
        return res.status(400).json({ message: "billingInterval must be 'monthly' or 'yearly'." });
      }
      updates.billingInterval = billingInterval;
    }
    if (subscriptionStart !== undefined) {
      updates.subscriptionStart = subscriptionStart ? new Date(subscriptionStart) : undefined;
    }
    if (req.file) {
      updates.imageUrl = buildImageUrl(req, `uploads/${req.file.filename}`);
    }

    const updated = await updateProductService(id, updates);
    if (!updated) return res.status(404).json({ message: "Not found" });
    return res.json(updated);
  } catch (err) {
    console.error("updateProduct:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function deleteProduct(req, res) {
  try {
    const { id } = req.params;
    const removed = await deleteProductService(id);
    if (!removed) return res.status(404).json({ message: "Not found" });
    return res.json({ message: "Deleted", id: removed._id });
  } catch (err) {
    console.error("deleteProduct:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}
