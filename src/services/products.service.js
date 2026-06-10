import { sheets } from "../config/google.js";

const SHEET_ID = process.env.GOOGLE_SHEET_ID;

/*
|--------------------------------------------------------------------------
| Tallas zapatillas
|--------------------------------------------------------------------------
*/

const SHOE_SIZES = [
  "25",
  "26",
  "27",
  "28",
  "29",
  "30",
  "31",
  "32",
  "33",
  "34",
  "35",
  "36",
  "37",
  "38",
  "39",
  "40",
  "41",
  "42",
  "43",
  "44",
  "45",
];

/*
|--------------------------------------------------------------------------
| Tallas ropa/accesorios
|--------------------------------------------------------------------------
*/

const OTHER_SIZES = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
];

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function normalizeShoeVariants(rows) {
  const variantsMap = {};

  for (const row of rows) {
    const tallas = [];

    SHOE_SIZES.forEach((size, index) => {
      const value = row[index + 3];

      if (value && Number(value) > 0) {
        const numericSize = Number(size);

        const isInfant =
          numericSize >= 25 &&
          numericSize <= 32;

        const precioAdulto =
          Number(row[24] || 0);

        const precioInfantil =
          Number(row[25] || 0);

        tallas.push({
          talla: size,

          stock: Number(value),

          tipo_edad: isInfant
            ? "infantil"
            : "adulto",

          precio: isInfant
            ? precioInfantil
            : precioAdulto,
        });
      }
    });

    const variant = {
      producto_id: row[0] || "",

      color: row[1] || "",

      imagen_url: row[2] || "",

      tallas,
    };

    if (!variantsMap[row[0]]) {
      variantsMap[row[0]] = [];
    }

    variantsMap[row[0]].push(variant);
  }

  return variantsMap;
}

function normalizeOtherVariants(rows) {
  const variantsMap = {};

  for (const row of rows) {
    const tallas = [];

    OTHER_SIZES.forEach((size, index) => {
      const value = row[index + 3];

      if (value && Number(value) > 0) {
        tallas.push({
          talla: size,

          stock: Number(value),

          precio: Number(row[9] || 0),
        });
      }
    });

    const variant = {
      producto_id: row[0] || "",

      color: row[1] || "",

      imagen_url: row[2] || "",

      tallas,
    };

    if (!variantsMap[row[0]]) {
      variantsMap[row[0]] = [];
    }

    variantsMap[row[0]].push(variant);
  }

  return variantsMap;
}

/*
|--------------------------------------------------------------------------
| Main Service
|--------------------------------------------------------------------------
*/

export async function getProducts() {
  const [
    productsResponse,
    shoeVariantsResponse,
    otherVariantsResponse,
  ] = await Promise.all([
    sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: "PRODUCTOS!A2:J",
    }),

    sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: "VARIANTES_ZAPATILLAS!A2:Z",
    }),

    sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: "VARIANTES_OTROS!A2:J",
    }),
  ]);

  const productRows =
    productsResponse.data.values || [];

  const shoeVariantRows =
    shoeVariantsResponse.data.values || [];

  const otherVariantRows =
    otherVariantsResponse.data.values || [];

  const shoeVariantsMap =
    normalizeShoeVariants(
      shoeVariantRows
    );

  const otherVariantsMap =
    normalizeOtherVariants(
      otherVariantRows
    );

  const products = productRows.map(
    (row) => {
      const productId = row[0];

      const categoria =
        row[3]?.toLowerCase().trim() ||
        "";

      const isShoe =
        categoria === "zapatillas";

      const variantes = isShoe
        ? shoeVariantsMap[productId] ||
          []
        : otherVariantsMap[
            productId
          ] || [];

      return {
        id: productId,

        sku: row[1] || "",

        nombre: row[2] || "",

        categoria,

        marca: row[4] || "",

        descripcion: row[5] || "",

        precio_desde: Number(
          row[6] || 0
        ),

        imagen_principal:
          row[7] || "",

        tipo_producto: row[8]
          ? row[8]
              .split(",")
              .map((item) =>
                item.trim()
              )
          : [],

        estado:
          row[9] || "activo",

        variantes,
      };
    }
  );

  return products;
}