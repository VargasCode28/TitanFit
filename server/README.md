# Backend de autenticación

El inicio y registro de sesión usan PostgreSQL. Las contraseñas se guardan con
`scrypt` y la sesión se conserva en una cookie HTTP-only firmada.

## Configuración

1. Crea una base de datos PostgreSQL y aplica el esquema:

   ```powershell
   psql "$env:DATABASE_URL" -f .\server\schema.sql
   ```

   También puedes ejecutar `schema.sql` desde el editor SQL de tu proveedor. Si la
   base ya existía, vuelve a ejecutar el archivo para agregar el rol, la tabla
   de productos, las reservas del carrito y las tablas para pedidos simulados.
2. Copia `.env.example` a `.env.local` y completa `DATABASE_URL` con la URL de
   conexión de tu base de datos.
3. Genera un secreto de sesión y guárdalo como `AUTH_SECRET` en `.env.local`:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

4. Inicia Next.js desde la carpeta `fullstack` con `npm run dev`. Crea una cuenta
   en `/auth/register` e inicia sesión en `/auth/login`.

## Administración de la tienda

Las cuentas nuevas tienen el rol `customer`. Para habilitar el panel en `/admin`,
registra primero tu cuenta y agrega su correo a `ADMIN_EMAIL` en `.env.local`.
Luego ejecuta:

```powershell
npm run seed:admin
```

Ejecuta `server/schema.sql` antes del seed. El script solo promueve una cuenta
existente; no crea usuarios ni asigna el rol desde la aplicación.

El panel permite publicar productos con precio, costo y stock en pesos chilenos.
Los productos publicados aparecen en el catálogo de la tienda. En el carrito,
Webpay y transferencia son métodos exclusivamente simulados. La opción "Solo
demostración" libera la reserva sin guardar un pedido ni modificar el stock;
"Compra de prueba" registra el pedido como simulado y descuenta el inventario
en una transacción. Ninguna opción procesa pagos reales ni recibe datos
bancarios o de tarjetas. Los pedidos simulados no se contabilizan como ingresos
en el panel de administración.

Los endpoints son `POST /api/auth/register`, `POST /api/auth/login` y
`POST /api/auth/logout`.

Los productos agregados al carrito reservan stock de forma compartida por
15 minutos. Al vencer o quitar un producto, las unidades vuelven a estar
disponibles. Si ya tienes una base creada, vuelve a aplicar `schema.sql` para crear las
tablas e índices de reservas y pedidos antes de usar el checkout simulado.
