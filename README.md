Tienda New Muscle (Next.js) con checkout Wompi.

## Wompi

1. Copia `.env.example` a `.env` y completa las llaves del [dashboard Wompi](https://comercios.wompi.co/).
2. En el dashboard, configura la URL de eventos a `https://TU_DOMINIO/api/wompi/events` (sandbox y producción por separado).
3. `NEXT_PUBLIC_APP_URL` debe ser la URL pública HTTPS del sitio (Wompi redirige a `/pago/resultado`).

Los pedidos pendientes/aprobados se guardan en `.data/orders/`.

## Caja

Los administradores cobran en `/admin`.

1. Define `ADMIN_PASSWORD` en `.env` (mínimo 8 caracteres) y reinicia el servidor.
2. En **Caja** arma la venta con productos del catálogo o con una orden de la plataforma.
3. Elige el origen (en mostrador, domicilio, QR o plataforma), ingresa los billetes y registra el cobro.
4. **Ventas** muestra cada cobro con su origen, el pago y la devuelta.

Las ventas quedan en `.data/sales/`.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
