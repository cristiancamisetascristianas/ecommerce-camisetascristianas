// Interruptores del sitio, controlados por variables de entorno (se fijan al compilar).
//
// VITE_PAGOS_ACTIVOS=true  → carrito, checkout y pago con Wompi disponibles.
// Cualquier otro valor (o sin definir) → solo se muestra el pedido por WhatsApp.
//
// Es el valor por defecto a propósito: si falta la variable, el sitio NO ofrece pagos
// en línea, que es el lado seguro.
export const PAGOS_ACTIVOS =
  String(import.meta.env.VITE_PAGOS_ACTIVOS ?? "").trim().toLowerCase() === "true";
