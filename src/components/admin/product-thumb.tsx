"use client";

import Image from "next/image";
import { useState } from "react";

export function ProductThumb({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (!src.startsWith("/") || failed) {
    return (
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-neutral-100 text-[10px] font-bold tracking-wide text-neutral-400">
        NM
      </span>
    );
  }

  return (
    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-black/5">
      <Image src={src} alt="" fill sizes="48px" className="object-contain p-1" onError={() => setFailed(true)} />
    </span>
  );
}
