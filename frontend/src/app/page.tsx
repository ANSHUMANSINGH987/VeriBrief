export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-6 py-16">
      <section className="nb-card w-full max-w-lg p-8">
        <div className="mb-6 inline-block border-[2.5px] border-ink bg-accent px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider text-ink">
          Phase 0 Ready
        </div>
        <h1 className="font-heading text-4xl font-bold tracking-tight text-ink">
          VeriBrief
        </h1>
        <p className="mt-3 font-sans text-base text-ink">
          Repository skeleton and design tokens initialized.
        </p>
      </section>
    </main>
  );
}
