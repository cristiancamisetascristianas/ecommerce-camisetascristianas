import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { BRAND, waLink } from "../data/site";
import { estadoDelPago } from "../lib/api";

const CONTENIDO = {
  cargando: {
    titulo: "Confirmando tu pago…",
    texto: "Estamos consultando el estado de tu transacción con Wompi.",
    icono: "…",
    clase: "pendiente",
  },
  exito: {
    titulo: "¡Pago recibido!",
    texto:
      "Gracias por tu compra. Te vamos a escribir por WhatsApp para confirmar el envío.",
    icono: "✓",
    clase: "exito",
  },
  pendiente: {
    titulo: "Tu pago está en proceso",
    texto:
      "Algunos medios de pago (como PSE) tardan un poco en confirmarse. Te avisamos apenas se apruebe.",
    icono: "…",
    clase: "pendiente",
  },
  error: {
    titulo: "El pago no se pudo completar",
    texto:
      "Puedes intentarlo de nuevo desde el carrito, o escribirnos si el problema sigue.",
    icono: "✕",
    clase: "error",
  },
  desconocido: {
    titulo: "Estamos confirmando tu pago",
    texto:
      "No pudimos consultar el estado en este momento. Si ya pagaste, te escribimos por WhatsApp apenas lo confirmemos; si tienes dudas, escríbenos.",
    icono: "…",
    clase: "pendiente",
  },
};

// Wompi devuelve al cliente a /pago/resultado/<pedido>?id=<transacción>.
// El estado real se consulta en el servidor (GET /payments/status de la API): nunca se
// confía en lo que venga en la URL del navegador.
const REINTENTOS_PENDIENTE = 12; // ~1 minuto esperando que un pago PSE se confirme
const MS_ENTRE_REINTENTOS = 5000;

export default function PagoResultado() {
  const { order: orderNumber } = useParams();
  const [params] = useSearchParams();
  const transactionId = params.get("id");

  const [estado, setEstado] = useState(transactionId ? "cargando" : "desconocido");

  useEffect(() => {
    if (!transactionId) return;

    let cancelado = false;
    let timer;
    let intentos = 0;

    async function consultar() {
      let siguiente = "desconocido";
      try {
        const data = await estadoDelPago(orderNumber, transactionId);
        if (data?.estado && CONTENIDO[data.estado]) {
          siguiente = data.estado;
        }
      } catch (err) {
        console.error("[pago-resultado]", err);
      }
      if (cancelado) return;
      setEstado(siguiente);

      if (siguiente === "pendiente" && ++intentos < REINTENTOS_PENDIENTE) {
        timer = setTimeout(consultar, MS_ENTRE_REINTENTOS);
      }
    }

    consultar();
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [orderNumber, transactionId]);

  const info = CONTENIDO[estado];

  return (
    <section className="section pago-resultado">
      <div className="container pago-resultado__box">
        <span className={`pago-resultado__icono pago-resultado__icono--${info.clase}`}>
          {info.icono}
        </span>
        <h1>{info.titulo}</h1>
        {orderNumber && (
          <p className="pago-resultado__pedido">Pedido {orderNumber}</p>
        )}
        <p>{info.texto}</p>

        <div className="pago-resultado__acciones">
          <a
            href={waLink(
              orderNumber
                ? `Hola, escribo por mi pedido ${orderNumber} en ${BRAND.name}.`
                : `Hola, tengo una pregunta sobre mi pago en ${BRAND.name}.`
            )}
            className="btn btn--wa"
            target="_blank"
            rel="noopener noreferrer"
          >
            Escribir por WhatsApp
          </a>
          <Link to="/catalogo" className="btn btn--ghost">
            Volver al catálogo
          </Link>
        </div>
      </div>
    </section>
  );
}
