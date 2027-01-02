"use client";
import { useRef } from "react";
import QRCode from "react-qr-code";
import { Download, Printer } from "lucide-react";
import { Button } from "./ui";

export function QrBox({ value, size = 180 }: { value: string; size?: number }) {
  return (
    <span className="inline-flex rounded-2xl border border-line bg-white p-3 shadow-card">
      <QRCode value={value} size={size} />
    </span>
  );
}

export function QrActions({ value, title, subtitle }: { value: string; title: string; subtitle?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const svgString = () => ref.current?.querySelector("svg")?.outerHTML ?? "";
  const download = () => {
    const blob = new Blob([svgString()], { type: "image/svg+xml" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "codigo-qr.svg"; a.click();
    URL.revokeObjectURL(a.href);
  };
  const print = () => {
    const w = window.open("", "_blank", "width=520,height=640");
    if (!w) return;
    w.document.write(`<html><head><title>${title}</title><style>body{font-family:Georgia,serif;text-align:center;padding:40px}h1{font-size:28px}p{color:#555}svg{width:320px;height:320px}</style></head><body><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ""}${svgString()}<p>${value}</p><script>window.print()</script></body></html>`);
    w.document.close();
  };
  return (
    <div className="flex flex-col items-center gap-3">
      <div ref={ref}><QrBox value={value} size={200} /></div>
      <p className="max-w-full break-all text-center text-[13px] text-muted">{value}</p>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={print}><Printer size={15} /> Imprimir</Button>
        <Button variant="secondary" onClick={download}><Download size={15} /> Descargar</Button>
      </div>
    </div>
  );
}
