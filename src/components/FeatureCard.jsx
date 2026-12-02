export default function FeatureCard({ icon: Icon, title, children }) {
  return (
    <article className="group rounded-xl border border-primary/10 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-gold/40 hover:shadow-md">
      <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-gold transition-colors group-hover:bg-gold group-hover:text-primary">
        <Icon size={20} strokeWidth={2} />
      </span>
      <h3 className="mt-5 font-heading text-base font-bold text-primary">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-primary/65">{children}</p>
    </article>
  );
}
