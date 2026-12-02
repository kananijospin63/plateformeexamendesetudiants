import { Link } from 'react-router-dom';

const variants = {
  gold: 'bg-gold text-primary hover:bg-amber-400',
  outline: 'border border-white text-white hover:bg-white hover:text-primary',
  primary: 'bg-primary text-white hover:bg-slate-800',
};

export default function Button({
  to,
  variant = 'gold',
  className = '',
  type = 'button',
  children,
  ...props
}) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
