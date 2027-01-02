export default function ConfigNotice() {
  return (
    <main className="max-w-xl mx-auto p-8">
      <h1 className="text-2xl font-bold mb-3">Falta configurar Firebase</h1>
      <p className="text-stone-600">Copia <code>.env.example</code> a <code>.env.local</code> (o añade las variables en Vercel) con los datos de tu proyecto Firebase y vuelve a desplegar. Ver README.</p>
    </main>
  );
}
