# Imagen de producción de Flota Rentandes (Next.js en modo standalone).
#   docker compose up -d --build
# Si Docker Hub limita las descargas, se puede usar la copia oficial en AWS:
#   docker build --build-arg NODE=public.ecr.aws/docker/library/node:22-alpine .
ARG NODE=node:22-alpine
FROM ${NODE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM ${NODE} AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM ${NODE} AS app
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 MIGRAR_AL_INICIAR=1
RUN addgroup -S flota && adduser -S flota -G flota && mkdir -p /datos/archivos && chown flota:flota /datos/archivos
COPY --from=build --chown=flota:flota /app/.next/standalone ./
COPY --from=build --chown=flota:flota /app/.next/static ./.next/static
COPY --from=build --chown=flota:flota /app/public ./public
COPY --from=build --chown=flota:flota /app/drizzle ./drizzle
USER flota
EXPOSE 3000
CMD ["node", "server.js"]
