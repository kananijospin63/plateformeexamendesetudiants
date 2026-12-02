const SRC = '/images/profil.png';

/** Avatar par défaut de tous les utilisateurs (image fournie dans public/images). */
export default function Avatar({ size = 36, className = '', alt = '' }) {
  return (
    <img
      src={SRC}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      className={`shrink-0 rounded-full bg-white object-cover ring-1 ring-primary/10 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
