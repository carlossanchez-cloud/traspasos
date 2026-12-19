# Flota Rentandes (versión nueva)

Plataforma de gestión de activos de Rentandes: **Sustitutos** (flota, mapa, solicitudes, asignaciones, actas con
firma del cliente, informes y gastos), **Inventario** (resumen, técnico y comercial), **Gestión de flota**
(mantenimiento, km adicional, repuestos, documentos, rentabilidad y KPIs), **Operaciones** (inspecciones de activos
nuevos con firma del cliente), **Recobros** (informes con historial de versiones) y **Administrador**.

Es la migración de la app anterior (React + Supabase, en la carpeta de arriba) a una sola aplicación:

| Pieza | Qué es |
| --- | --- |
| **Next.js 16** | Pantallas y servidor en el mismo proyecto. Las reglas del negocio viven en `src/server/servicios/`. |
| **PostgreSQL 16** | La base de datos. Corre en Docker. |
| **Drizzle** | Define las tablas (`src/server/db/schema.ts`) y sus cambios (`drizzle/`). |
| **Docker** | Levanta la base (y, si quieres, la app completa) con un solo comando. |

---

## 1. Lo que hay que instalar (una sola vez)

1. **Node.js 22** (versión LTS): <https://nodejs.org>. Para comprobar, en una terminal: `node -v` → `v22…`
2. **Docker Desktop**: <https://www.docker.com/products/docker-desktop/>. Ábrelo y déjalo corriendo.
3. **Git**: <https://git-scm.com> (si ya clonaste el repositorio, ya lo tienes).

## 2. Correrla en tu computador

En una terminal, dentro de la carpeta `flota`:

```bash
# 1) La primera vez: configuración local (ya trae el acceso de prueba encendido)
cp .env.example .env.local          # en Windows (PowerShell): copy .env.example .env.local

# 2) Encender la base de datos (Docker Desktop debe estar abierto)
docker compose up -d db

# 3) La primera vez: instalar dependencias
npm install

# 4) Arrancar la app (al arrancar crea o actualiza las tablas y, si la base está vacía, carga los datos de prueba)
npm run dev
```

Abre <http://localhost:3000>. En la pantalla de entrada aparecen los botones **Admin / Gestor / Lector** para
entrar sin Google (solo en tu computador; en producción no existen).

Los días siguientes basta con: abrir Docker Desktop → `docker compose up -d db` → `npm run dev`.

## 3. Comandos útiles

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Arranca la app en modo desarrollo (se recarga sola al guardar cambios). |
| `npm run lint` | Revisa los tipos de TypeScript. |
| `npm test` | Corre las pruebas de las reglas del negocio. |
| `npm run db:migrate` | Aplica los cambios de tablas pendientes. |
| `npm run db:generate` | Después de cambiar `schema.ts`: crea el archivo de cambio en `drizzle/`. |
| `npm run db:seed` | Carga ciudades, los 24 vehículos y 3 usuarios de prueba (solo si la base está vacía). |
| `npm run db:importar` | Copia los datos reales desde Supabase (ver abajo). |
| `docker compose down` | Apaga la base (los datos se conservan). |

## 4. Traer los datos reales desde Supabase

```bash
SUPABASE_DB_URL="postgresql://postgres.xxxx:CLAVE@aws-0-xx.pooler.supabase.com:5432/postgres" \
SUPABASE_URL="https://xxxx.supabase.co" \
SUPABASE_SERVICE_KEY="clave service_role" \
npm run db:importar
```

- `SUPABASE_DB_URL`: Supabase → *Project Settings → Database → Connection string* (URI, modo *Session*).
- `SUPABASE_URL` y `SUPABASE_SERVICE_KEY` (*Project Settings → API*): para bajar las fotos y firmas. Sin ellas se
  copian solo los datos.
- Se puede correr varias veces: no duplica lo que ya está. Los usuarios conservan su rol y las actas su número.
- Estas claves son secretas: no las guardes en el repositorio.

## 5. Publicarla (producción)

La imagen de producción se arma con el `Dockerfile`. Al arrancar crea o actualiza las tablas sola.

```bash
docker compose up -d --build
```

Variables que hay que definir en el servidor (archivo `.env` junto a `docker-compose.yml`):

| Variable | Valor |
| --- | --- |
| `APP_URL` | La dirección pública, p. ej. `https://flota.rentandes.com` (se usa en el enlace de firma del cliente). |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google Cloud Console → Credenciales → ID de cliente OAuth. URI de redirección: `APP_URL/api/auth/google/callback`. Solo entran correos `@rentandes.com`. |
| `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_ENDPOINT` | Opcional: guardar fotos en S3 (o compatible) en vez del volumen de Docker. |

Si Docker Hub limita las descargas (`429 Too Many Requests`), se puede usar la copia oficial de la imagen de Node
en AWS: `docker build --build-arg NODE=public.ecr.aws/docker/library/node:22-alpine .`

## 6. Cómo está organizado

```
src/
  app/                    Pantallas (una carpeta por ruta)
    (app)/sustitutos/     Flota, mapa, solicitar, asignaciones, actas, informes, gastos, ficha del vehículo
    (app)/inventario/     Resumen, técnico, comercial
    (app)/gestion-flota/  Mantenimiento, km adicional, costos de repuestos, documental, rentabilidad, KPIs
    (app)/operaciones/    Inspecciones de activos nuevos (entrega y recibido)
    (app)/recobros/       Informes de recobro; cada corrección es una versión nueva
    (app)/admin/          Ciudades y roles
    (app)/[modulo]/       Portada de cada módulo y pantallas aún sin construir (salen de src/lib/navegacion.ts)
    acta-publica/[id]/    Página que abre el cliente para firmar un acta (sin entrar)
    inspeccion-publica/[id]/  Lo mismo para una inspección de activo nuevo
    api/                  Login con Google y entrega de fotos
  components/             Piezas de pantalla (ui/ = botones, tarjetas, modales…)
  lib/dominio/            Reglas puras con pruebas (checklist, ciclos de actas, mantenimiento, inventario…)
  server/
    db/                   Tablas y conexión
    servicios/            Reglas del negocio: asignar, firmar actas, mover estados del vehículo, inventario…
    auth/                 Sesión y permisos por rol
drizzle/                  Cambios de la base, en orden
scripts/                  Migrar, semilla e importación desde Supabase
```

**Roles:** *Administrador general* (todo), *Gestor* (crea solicitudes, actas, inspecciones y recobros), *Lector* (solo ve). Cada acción del
servidor revisa el rol antes de guardar; los botones de la pantalla solo son una ayuda.
