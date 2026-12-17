import { brand } from "@/data/site";

const WHATSAPP_HREF = `https://wa.me/${brand.whatsapp.replace(/\D/g, "")}`;

export function WhatsAppButton() {
  return (
    <a
      href={WHATSAPP_HREF}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp"
      className="fixed right-4 bottom-4 z-50 flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_24px_rgba(16,17,20,0.28)] transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#ff2a1f] sm:right-6 sm:bottom-6"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-7 fill-current">
        <path d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.99.56 3.85 1.54 5.45L2 22l4.89-1.63a9.9 9.9 0 0 0 5.15 1.42h.01c5.46 0 9.89-4.4 9.89-9.83C21.94 6.4 17.5 2 12.04 2Zm5.52 14.05c-.23.65-1.34 1.2-1.86 1.28-.48.07-1.09.1-1.76-.11-.41-.13-.93-.3-1.6-.59-2.81-1.22-4.64-4.06-4.78-4.25-.14-.19-1.14-1.52-1.14-2.9 0-1.38.72-2.06.98-2.34.26-.28.56-.35.75-.35.19 0 .38 0 .54.01.17.01.41-.07.64.49.23.56.79 1.93.86 2.07.07.14.12.3.02.49-.1.19-.14.3-.28.46-.14.16-.3.36-.43.48-.14.14-.29.29-.12.56.16.28.73 1.2 1.56 1.95 1.08.96 1.98 1.26 2.26 1.4.28.14.44.12.6-.07.16-.19.7-.81.89-1.09.19-.28.38-.23.64-.14.26.09 1.67.79 1.95.93.28.14.47.21.54.33.07.12.07.69-.16 1.34Z" />
      </svg>
    </a>
  );
}
