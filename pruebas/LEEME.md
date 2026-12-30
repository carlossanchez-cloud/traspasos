# Prueba de punta a punta del módulo Sustitutos

Recorre con un navegador (Playwright) todos los botones de Sustitutos contra una base de datos simulada en memoria
(`mock.mjs`), que imita las reglas de los pasos SQL (consecutivo, ciclo entrega → recibido, estados del vehículo,
asignar, tercerizar, cancelar, eliminar actas, revisar recepción). No toca Supabase ni datos reales.

```bash
VITE_SUPABASE_URL=http://mock.local VITE_SUPABASE_ANON_KEY=mock npx vite build --outDir /tmp/dist-mock
npx vite preview --outDir /tmp/dist-mock --port 4173 &
node pruebas/flujo.mjs
```

Imprime cada paso como PASA / FALLA y los errores de JavaScript de la página; los pasos que fallan dejan una captura
`falla-NN.png` en `pruebas/`. No prueba las reglas reales de la base de datos (permisos, RLS): esas se prueban en el
link de prueba con Supabase.
