import { InfoPage } from "@/components/content/info-page";
import { brand } from "@/data/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacidad",
  description: "Qué datos usa New Muscle y cuáles se quedan en tu navegador.",
};

export default function PrivacyPage() {
  return (
    <InfoPage
      eyebrow="Legal"
      title="Privacidad"
      lede="Pedimos solo lo necesario para responderte y para entregar un pedido pagado con Wompi."
      sections={[
        {
          heading: "Datos que puedes dejar",
          paragraphs: [
            "En el formulario de contacto: nombre, correo y el mensaje. En esta versión el servidor valida el formato y no guarda el mensaje en una base de datos.",
            "El carrito se guarda en el almacenamiento local de este navegador, con el identificador del producto y la cantidad.",
            "Al pagar: nombre, correo, celular y dirección de envío. Esos datos se envían a Wompi para procesar el cobro y se guardan en el servidor junto a la referencia del pedido.",
          ],
        },
        {
          heading: "Qué no hacemos",
          paragraphs: [
            "No vendemos datos. No pedimos ni almacenamos el número de tarjeta: el cobro lo procesa Wompi. No usamos el correo para una lista de promociones si no lo pides.",
          ],
        },
        {
          heading: "Tus solicitudes",
          paragraphs: [
            `Para acceso, corrección o eliminación, escribe a ${brand.privacyEmail}. Incluye el correo con el que nos contactaste.`,
          ],
        },
      ]}
    />
  );
}
