# DATAK · Levantamiento — App de campo

App instalable en tu celular para llenar la ficha de levantamiento de clientes
sin papel, y generar Excel y Word automáticamente.

## ¿Qué hace?

- El mismo formulario de la ficha en papel, en 6 secciones, en tu teléfono.
- Autocompleta colonias de Gómez Palacio, Lerdo y Torreón mientras escribes
  (si no aparece la colonia, la puedes escribir libre y se guarda para la
  próxima vez).
- Calcula solo el total de adeudos (agua + luz + predial) y lo pasa a la
  Sección 6.
- Guarda cada ficha en tu teléfono (funciona sin internet).
- Genera, con un botón:
  - **Excel de la ficha individual** (ese cliente)
  - **Word de la ficha individual**, listo para imprimir si hace falta
  - **Excel acumulativo de "base de datos"** con todos los clientes
- Respaldo automático en Google Drive (opcional, requiere un paso de
  configuración único — ver abajo).

## Instalación en tu Android (como app, sin Google Play)

1. Sube esta carpeta completa a un hosting gratuito de archivos estáticos.
   Las opciones más sencillas:
   - **GitHub Pages** (gratis, recomendado si ya usas GitHub)
   - **Netlify Drop** (arrastras la carpeta a netlify.com/drop y te da un
     link en segundos, sin necesidad de cuenta)
   - **Cloudflare Pages**
2. Abre el link resultante en Chrome en tu Android.
3. Verás un aviso o lo encontrarás en el menú ⋮ de Chrome: **"Instalar app"**
   o **"Agregar a pantalla de inicio"**.
4. Listo — el ícono de DATAK queda en tu pantalla de inicio como cualquier
   otra app, abre a pantalla completa, y funciona sin internet una vez
   cargada la primera vez.

> Nota: por seguridad, los navegadores solo permiten instalar como app un
> sitio servido por **HTTPS** (o `localhost`). Cualquiera de los hostings
> de arriba ya te da HTTPS automáticamente y gratis.

## Uso diario

1. Abre la app, llena la ficha con el cliente.
2. Presiona **Guardar** — la ficha queda en el teléfono.
3. Presiona **XLS** o **Word** si quieres ese documento de inmediato, o
   simplemente sigue con el siguiente cliente.
4. En la pestaña **Clientes** ves todas las fichas guardadas, puedes buscar
   por nombre o colonia, y tocar una para editarla.
5. En **Ajustes** puedes descargar la base de datos completa en Excel en
   cualquier momento (todas las fichas juntas, una fila por cliente).

## Activar el respaldo en Google Drive (opcional, un solo paso)

Por ahora el botón "Conectar Google Drive" muestra instrucciones porque
falta una credencial (Client ID) que solo se configura una vez:

1. Ve a [Google Cloud Console](https://console.cloud.google.com/).
2. Crea un proyecto nuevo (gratis).
3. Ve a "APIs y servicios" → "Pantalla de consentimiento OAuth" → configúrala
   como app externa, con tu correo.
4. Ve a "Credenciales" → "Crear credenciales" → "ID de cliente de OAuth" →
   tipo **Aplicación web** → agrega el dominio donde subiste la app en
   "Orígenes de JavaScript autorizados".
5. Copia el Client ID generado.
6. Abre el archivo `app.js`, busca la línea:
   ```js
   const GOOGLE_CLIENT_ID = "";
   ```
   y pega tu Client ID entre las comillas.
7. Vuelve a subir la app actualizada a tu hosting.

Mientras no hagas este paso, puedes seguir respaldando manualmente con el
botón "Descargar base de datos (Excel)" y subir ese archivo a Drive a mano
desde la app de Drive — toma 10 segundos y no requiere ninguna
configuración.

## Archivos del proyecto

```
index.html          → estructura de la app (formulario, listas, ajustes)
app.js               → toda la lógica (cálculos, guardado, Excel, Word, Drive)
colonias.js          → lista de colonias de la Comarca Lagunera
manifest.webmanifest → hace la app instalable
service-worker.js    → hace la app funcionar sin internet
icons/               → íconos de la app
lib/                 → librerías para generar Excel (xlsx) y Word (docx)
```

## Privacidad de los datos

Toda la información (incluyendo NSS y contraseñas de Mi Cuenta Infonavit) se
guarda únicamente en el almacenamiento local de tu teléfono, salvo que
conectes el respaldo en Google Drive — en ese caso se sube solo el archivo
Excel a tu propia cuenta de Drive, a la que solo tú tienes acceso.
