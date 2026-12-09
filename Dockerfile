# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Etapa 1: compilar el front con Vite.
#
# OJO: las variables VITE_* NO se leen al arrancar el contenedor. Vite las
# incrusta en el JavaScript durante `npm run build`. Por eso entran como ARG
# de build, no como variables de entorno del contenedor. En Dokploy se
# definen en: Application → Environment → "Build-time Arguments".
# Si cambias una, hay que volver a construir (Redeploy), no solo reiniciar.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app

ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_API_URL
ARG VITE_PAGOS_ACTIVOS=false
ARG VITE_APP_VERSION=1.0.0

# Vite las lee de process.env al compilar. Solo viven en esta etapa: la
# imagen final (nginx) no contiene ni el código fuente ni estas variables.
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY \
    VITE_API_URL=$VITE_API_URL \
    VITE_PAGOS_ACTIVOS=$VITE_PAGOS_ACTIVOS \
    VITE_APP_VERSION=$VITE_APP_VERSION

# Primero solo las dependencias: mientras package*.json no cambie, Docker
# reutiliza esta capa y los redeploys son mucho más rápidos.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Falla el build (en vez de publicar un sitio en blanco) si falta algo.
RUN test -n "$VITE_SUPABASE_URL" && test -n "$VITE_SUPABASE_ANON_KEY" \
    || (echo "ERROR: faltan VITE_SUPABASE_URL y/o VITE_SUPABASE_ANON_KEY como Build-time Arguments" && exit 1)
# La API solo hace falta si los pagos en línea están activos.
RUN if [ "$VITE_PAGOS_ACTIVOS" = "true" ] && [ -z "$VITE_API_URL" ]; then \
      echo "ERROR: VITE_PAGOS_ACTIVOS=true requiere VITE_API_URL como Build-time Argument"; exit 1; \
    fi

RUN npm run build

# ---------------------------------------------------------------------------
# Etapa 2: servir los archivos estáticos con Nginx.
# ---------------------------------------------------------------------------
FROM nginx:stable-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
