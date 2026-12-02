// Classes partagées par les champs de formulaire (Contact, Connexion).
export function inputClass(hasError) {
  return [
    'w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-primary shadow-sm outline-none transition-colors',
    'placeholder:text-primary/35 focus:ring-2',
    hasError
      ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
      : 'border-primary/15 focus:border-gold focus:ring-gold/20',
  ].join(' ');
}
