# Integración de pagos Wompi — New Muscle

Checklist para dejar el cobro en línea listo en producción (o sandbox).

## 1. Cuenta Wompi

1. Entra a [comercios.wompi.co](https://comercios.wompi.co/) y crea o inicia sesión en el comercio.
2. Completa los datos del negocio (NIT, cuenta bancaria, etc.) según te pida Wompi.
3. En **Desarrolladores**, copia:
   - Llave pública (`pub_test_…` o `pub_prod_…`)
   - Llave privada (`prv_test_…` o `prv_prod_…`)
   - Secreto de integridad (`…_integrity_…`)
   - Secreto de eventos (`…_events_…`)

Usa **sandbox** (`*_test_*`) mientras pruebas. Pasa a **producción** (`*_prod_*`) solo cuando vayas a cobrar de verdad.

## 2. Variables de entorno

En el servidor (o en `.env` local), completa:

```bash
NEXT_PUBLIC_APP_URL=https://TU_DOMINIO.com
NEXT_PUBLIC_WOMPI_PUBLIC_KEY=pub_test_...
WOMPI_INTEGRITY_SECRET=test_integrity_...
WOMPI_EVENTS_SECRET=test_events_...
WOMPI_PRIVATE_KEY=prv_test_...
```

Notas:

- `NEXT_PUBLIC_APP_URL` **sin** barra final. Debe ser la URL pública HTTPS del sitio.
- La llave pública es la única que puede ir al navegador.
- Los tres secretos/privada **nunca** van al frontend ni a git.
- Tras cambiar el `.env`, reinicia el proceso de Next (`npm run build` + `npm start`, o el reinicio de tu proceso/PM2/systemd).

Plantilla: `.env.example`.

## 3. Webhook de eventos

En el dashboard Wompi → **Desarrolladores** → URL de eventos:

| Ambiente   | URL                                              |
|------------|--------------------------------------------------|
| Sandbox    | `https://TU_DOMINIO.com/api/wompi/events`        |
| Producción | `https://TU_DOMINIO.com/api/wompi/events`        |

Configura una URL distinta por ambiente si Wompi lo pide. El endpoint debe responder `200` y estar en **HTTPS**.

Esa ruta ya está implementada: valida la firma del evento y actualiza el pedido en `.data/orders/`.

## 4. Probar el flujo

1. Arranca la tienda y abre `/carrito` con al menos un producto.
2. Completa nombre, correo, celular (10 dígitos, empieza en 3), dirección, ciudad y departamento.
3. Pulsa **Pagar con Wompi**.
4. En sandbox usa las [tarjetas / medios de prueba](https://docs.wompi.co/docs/colombia/ambientes-wompi/) de la documentación.
5. Al terminar debes llegar a `/pago/resultado?id=…` con el estado de la transacción.
6. Confirma que en el servidor exista un archivo en `.data/orders/` con esa referencia y que, tras el webhook, el `status` pase a `APPROVED` (u otro estado final).

Si el botón dice que Wompi no está configurado, falta `NEXT_PUBLIC_WOMPI_PUBLIC_KEY` o el reinicio del proceso.

## 5. Producción

1. Sustituye todas las llaves por las de **producción**.
2. Pon `NEXT_PUBLIC_APP_URL` con el dominio real (`https://…`).
3. Vuelve a configurar la URL de eventos en el dashboard de producción.
4. Haz un pago real de monto bajo y verifica:
   - resultado en `/pago/resultado`
   - pedido en `.data/orders/`
   - dinero en el dashboard Wompi
5. Asegura que el proceso de Node tenga permiso de escritura en `.data/orders/` (ahí se guardan los pedidos).

## 6. Operación diaria

- Los pedidos quedan en `.data/orders/<referencia>.json` (referencia, ítems, cliente, monto, estado, `transactionId`).
- Para soporte al cliente usa la **referencia** (`NM-…`) o el **ID de transacción** de Wompi.
- Devoluciones: según política de la tienda; el reembolso se gestiona en el dashboard Wompi / mismo medio de pago.
- Backups: incluye la carpeta `.data/` si quieres conservar el historial de pedidos (no está en git).

## Rutas ya implementadas

| Ruta                     | Rol                                      |
|--------------------------|------------------------------------------|
| `/carrito`               | Formulario + widget Wompi                |
| `/api/wompi/checkout`    | Crea pedido y firma de integridad        |
| `/api/wompi/events`      | Webhook de `transaction.updated`         |
| `/pago/resultado`        | Consulta estado y muestra el resultado   |

## Docs oficiales

- [Widget y Checkout Web](https://docs.wompi.co/docs/colombia/widget-checkout-web/)
- [Eventos / webhooks](https://docs.wompi.co/docs/colombia/eventos/)
- [Ambientes y pruebas](https://docs.wompi.co/docs/colombia/ambientes-wompi/)
