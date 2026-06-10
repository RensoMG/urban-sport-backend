import { getProducts } from "../services/products.service.js";

export async function getProductsController(req, res) {
  try {
    const products = await getProducts();

    res.json({
      ok: true,
      data: products,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      ok: false,
      message: "Error loading products",
    });
  }
}