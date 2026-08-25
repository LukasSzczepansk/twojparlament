"use client";

import { useState } from "react";
import { Link2, Check } from "lucide-react";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { Button } from "@/components/ui/primitives";

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`;
  const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  const wykopHref = `https://www.wykop.pl/dodaj?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`;

  return (
    <Dropdown trigger={() => <Button variant="secondary" size="sm">Udostępnij</Button>} align="end">
      {() => (
        <>
          <DropdownItem onClick={copyLink}>
            {copied ? <Check className="h-4 w-4 text-[var(--color-positive-600)]" /> : <Link2 className="h-4 w-4" />}
            {copied ? "Skopiowano" : "Kopiuj link"}
          </DropdownItem>
          <DropdownItem href={xHref}>
            <span className="text-sm font-bold">X</span> Udostępnij na X
          </DropdownItem>
          <DropdownItem href={fbHref}>
            <span className="text-sm font-bold">f</span> Udostępnij na Facebooku
          </DropdownItem>
          <DropdownItem href={wykopHref}>
            <span className="text-sm font-bold">W</span> Udostępnij na Wykopie
          </DropdownItem>
        </>
      )}
    </Dropdown>
  );
}
