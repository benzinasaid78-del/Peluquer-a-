import Link from "next/link";
export default function Home() {
  return (
    <main className="max-w-2xl mx-auto p-8 text-center">
      <h1 className="text-4xl font-bold mb-4">Reservas para tu salón</h1>
      <p className="text-stone-600 mb-8">Página de reservas con enlace y QR, agenda del dueño, recordatorios y tarjeta de fidelidad. Sin app para tus clientes.</p>
      <div className="flex gap-3 justify-center">
        <Link href="/login" className="bg-stone-900 text-white px-5 py-3 rounded-xl">Entrar como dueño</Link>
        <Link href="/dashboard" className="border px-5 py-3 rounded-xl">Mi agenda</Link>
      </div>
    </main>
  );
}
