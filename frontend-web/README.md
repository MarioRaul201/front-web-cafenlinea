# Cafe Online · Página y panel web

Cafe Online permite pedir comida en la cafetería de la escuela **sin hacer fila**: el alumno pide desde la **app móvil** (Android) y pasa a recogerlo cuando está listo.

Este repositorio es la **página web de Cafe Online**:

- Una **portada pública** que explica el servicio, con el registro de cafeterías, preguntas frecuentes, contacto, términos y aviso de privacidad.
- El **panel de las cafeterías** (dueños y vendedores), donde llegan los pedidos que hacen los alumnos desde la app, se preparan, se entregan y se mantiene el menú al día.
- El **panel de administración** del equipo de Cafe Online, donde se aprueban o rechazan las cafeterías que se registran.

Los datos (pedidos, productos, cafeterías) vienen de otro programa llamado **backend** (repo `Basededatosavanzadas`). La página le pide la información y el backend se la manda.

- Ver la página publicada: https://front-web-cafenlinea.onrender.com
- Backend (de donde salen los datos): https://basededatosavanzadas.onrender.com

## ¿Quién puede entrar?

| Cuenta | Para qué |
|---|---|
| **Dueño** (`JEFE`) | Se registra solo desde la página. Administra sus cafeterías, su menú, sus vendedores y ve sus ventas. |
| **Vendedor** | Su cuenta la crea el dueño. Atiende los pedidos y el menú de su cafetería. |
| **Administrador** (`ADMIN_PLATAFORMA`) | El equipo de Cafe Online. Revisa las solicitudes de las cafeterías, las escuelas y las monedas. |

Los alumnos usan la app móvil; si intentan entrar aquí, la página se los indica.

Cuentas de prueba (contraseña `demo123`):

| Rol | Correo |
|---|---|
| Dueño | `jefe@ulsa.mx` |
| Vendedor | `vendedor@ulsa.mx` |
| Administrador | `admin@cafeenlinea.mx` |

> Ojo: estas cuentas usan la base de datos real del equipo. Lo que cambies (estados de pedidos, productos, cafeterías, solicitudes) también lo ve la app móvil.

## Lo que ya funciona

### Página pública

- **Portada**: cómo funciona para los alumnos, qué ofrece a las cafeterías, preguntas frecuentes y contacto (correo y WhatsApp).
- **Registro de cafeterías** en dos pasos: datos del negocio y de la cuenta, y luego el **código de 6 dígitos** que llega al correo. La escuela se busca con sugerencias; si no existe, se agrega con su ciudad. El negocio queda **en revisión** hasta que el administrador lo aprueba.
- **Iniciar sesión** y **recuperar la contraseña** con un código por correo.
- **Términos y condiciones**, **aviso de privacidad** y página de "no encontrado".

### Panel de la cafetería

| Sección | Vendedor | Dueño |
|---|---|---|
| **Pedidos**: tablero Nuevos → Aceptados → En preparación → Listos, con lo que compró el alumno, sus notas, la hora de recogida y el aviso de pedidos nuevos (sonido y título de la pestaña) | ✅ | ✅ |
| **Entregar** un pedido con el código de recogida del alumno; **cancelar** o marcar **no recogido** con confirmación y motivo | ✅ | ✅ |
| Cada comanda muestra el **nombre del alumno** y los **extras y notas debajo de su platillo** | ✅ | ✅ |
| El tablero muestra **solo los pedidos de hoy**; los de días anteriores se pueden ver o **cerrar de una vez** | ✅ | ✅ |
| **Historial**: pedidos por periodo y estado, ventas entregadas y la bitácora de cada pedido | ✅ | ✅ |
| **Productos**: crear y editar platillos, marcar agotado, reponer existencias, productos **listos para entregar** y **extras** (ej. leche de almendra solo en Café) | ✅ | ✅ |
| **Productos**: cambiar los tiempos de preparación | — | ✅ |
| **Ventas** de la cafetería: ventas, pedidos, ticket promedio, tiempos, pedidos por hora o por día y lo más vendido (hoy, ayer, 7 o 30 días) | ✅ | ✅ |
| **Resumen** del negocio: corte acumulado de todas sus cafeterías | — | ✅ |
| **Cafeterías**: registrar cafeterías nuevas y cambiar entre ellas | — | ✅ |
| **Vendedores**: dar de alta vendedores (con el código que le llega al vendedor a su correo) | — | ✅ |
| **Mi cuenta**: foto, nombre y cambiar contraseña | ✅ | ✅ |

Mientras el negocio está en revisión (o si lo rechazan), el dueño ve un aviso arriba de todas las secciones.

### Panel de administración

- **Negocios**: solicitudes en revisión, aprobadas y rechazadas, con su dueño y sus cafeterías. Se pueden **aprobar**, **rechazar con motivo** (el dueño lo ve) y **dar de baja**.
- **Escuelas**: suspender o reactivar una escuela.
- **Monedas**: ver y agregar las monedas de los precios.

Además: modo claro y oscuro, funciona en el celular y recuerda la sesión y la última cafetería elegida.

Las existencias **bajan solas** cuando un alumno hace un pedido y **se regresan** si el pedido se cancela.

## ¿Con qué está hecho?

- **React**: para construir la página por piezas (barra de arriba, tablero, tarjetas de pedidos…).
- **Vite**: para correr la página en tu computadora mientras programas.
- **Bootstrap**: para la base de estilos.

## Cómo correrlo en tu computadora

**Antes de empezar** necesitas tener instalado **Node.js** (versión 18 o más nueva). Lo descargas de https://nodejs.org.

Abre una terminal dentro de esta carpeta y sigue los pasos:

**1. Instala lo que necesita el proyecto** (solo la primera vez):

```bash
npm install
```

**2. Crea tu archivo `.env`** copiando la plantilla:

```bash
cp .env.example .env
```

En Windows con PowerShell: `Copy-Item .env.example .env`

**3. Enciende la página:**

```bash
npm run dev
```

**4. Ábrela en tu navegador:** http://localhost:5173

Para apagarla, en la terminal presiona `Ctrl + C`.

> Si la primera vez tarda en entrar (hasta 1 minuto), es normal: el backend está en un servicio gratuito que se "duerme" cuando nadie lo usa y tarda en despertar.

## ¿Qué es el archivo `.env`?

Es un archivo donde se guardan **configuraciones**, en este caso la dirección del backend:

```
VITE_API_URL=https://basededatosavanzadas.onrender.com/
```

Así la página sabe a dónde pedir los datos. Si algún día el backend cambia de dirección, solo cambias esta línea, sin tocar el código. Si no hay `.env`, se usa la dirección de Render.

- El `.env` **no se sube a GitHub**, porque en otros proyectos ahí se guardan contraseñas.
- El `.env.example` **sí se sube**. Es una copia de ejemplo para que cualquiera sepa qué poner en su propio `.env`.

## Cosas a tomar en cuenta

- El backend no avisa al instante cuando llega un pedido, así que el panel **pregunta cada 10 segundos** si hay pedidos nuevos.
- La página es de una sola pantalla con **rutas limpias** (`/`, `/entrar`, `/registro`, `/pedidos`, `/resumen`…), así la sección sobrevive a un F5. Las direcciones viejas con `#` (`/#pedidos`) se pasan solas a la nueva forma.
- **En Render hace falta una regla** para que un F5 en `/pedidos` no dé error: en el sitio, *Redirects/Rewrites* → origen `/*`, destino `/index.html`, acción **Rewrite**. En tu computadora (`npm run dev` y `npm run preview`) ya funciona sin hacer nada.
- Los extras llegan del backend como piezas sueltas; la app escribe en las notas a qué platillo va cada uno (`1× Café (+ Leche vegetal): sin azúcar`) y el panel los acomoda debajo de su platillo (`src/utils/notasPedido.js`).
- El nombre del alumno, el motivo de cancelación y el estado **No recogido** necesitan el backend nuevo. Con el backend anterior el panel sigue funcionando: muestra los últimos caracteres del alumno y no ofrece "No lo recogieron".
- **Ventas** se calcula en el navegador con los pedidos de la cafetería, por eso también la ve el vendedor. El **Resumen** del negocio sale del reporte del backend (acumulado) y solo lo ve el dueño.
- Si el servidor no tiene configurado el envío de correos, el registro se hace sin código (el backend lo permite en ese caso).
- El correo y el WhatsApp de soporte están en `src/utils/empresa.js`.

## ¿Dónde está cada cosa?

```
src/
├── App.jsx            → el archivo principal: sesión, rutas (#…), secciones según el rol
├── services/api.js    → el código que le pide y le manda datos al backend
├── hooks/             → useColaPedidos: revisa la cola cada 10 s y detecta pedidos nuevos
├── components/
│   ├── publico/       → portada, marco de las páginas públicas, términos, privacidad y 404
│   ├── Login, RegistroDueno, RecuperarPassword, CodigoCorreo → acceso y registro
│   ├── Lateral, MiCuenta, AvisoNegocio, Modal, Icons, CampoEscuela, CampoPassword
│   ├── pedidos/       → tablero, tarjeta y detalle de pedido, botones de estado, historial
│   ├── productos/     → lista de productos y formulario para crear/editar
│   ├── resumen/       → resumen del negocio (dueño) y ventas de la cafetería con su gráfica
│   ├── cafeterias/    → lista de cafeterías y registro de una nueva
│   ├── vendedores/    → vendedores del dueño y alta de uno nuevo
│   └── admin/         → negocios, escuelas y monedas (administrador)
└── utils/             → ayudas: precios ($45.00), horas, estados, validaciones, cálculos del resumen y datos de la empresa
```
