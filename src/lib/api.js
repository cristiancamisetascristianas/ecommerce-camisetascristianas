// Cliente de la API de pedidos y pagos (proyecto aparte: api-camisetas-cristianas).
// VITE_API_URL se incrusta al compilar (Dokploy → Build-time Arguments).

const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function pedir(ruta, opciones) {
  if (!BASE) {
    throw new ApiError("Falta VITE_API_URL: el sitio no sabe dónde está la API.", 0);
  }
  let res;
  try {
    res = await fetch(BASE + ruta, opciones);
  } catch {
    throw new ApiError("No se pudo conectar con el servidor. Intenta de nuevo.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data?.error || "Ocurrió un error. Intenta de nuevo.", res.status);
  }
  return data;
}

export const crearPedido = (body) =>
  pedir("/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export const estadoDelPago = (order, transactionId) =>
  pedir(
    `/payments/status?order=${encodeURIComponent(order)}&id=${encodeURIComponent(transactionId)}`
  );
