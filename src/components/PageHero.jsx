export default function PageHero({ eyebrow, title, description, children }) {
  return (
    <section className="relative overflow-hidden bg-primary">
      <div className="absolute inset-0 bg-grid" aria-hidden="true" />
      <div
        className="absolute -right-24 -top-32 h-72 w-72 rounded-full bg-gold/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{eyebrow}</p>
        )}
        <h1 className="mt-3 animate-slide-up font-heading text-3xl font-extrabold text-white sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-2xl animate-fade-in text-base leading-relaxed text-white/70">
            {description}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
