const alignment = {
  left: 'text-left',
  center: 'mx-auto text-center',
};

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'center',
  light = false,
  className = '',
}) {
  return (
    <div className={`max-w-2xl ${alignment[align]} ${className}`}>
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{eyebrow}</p>
      )}
      <h2
        className={`mt-3 font-heading text-3xl font-bold sm:text-4xl ${
          light ? 'text-white' : 'text-primary'
        }`}
      >
        {title}
      </h2>
      {description && (
        <p className={`mt-4 text-base leading-relaxed ${light ? 'text-white/70' : 'text-primary/70'}`}>
          {description}
        </p>
      )}
    </div>
  );
}
