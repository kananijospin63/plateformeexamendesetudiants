import { SITE_NAME } from '../utils/constants.js';

const YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="bg-primary py-6 text-center text-sm text-white/70">
      <p>
        © {YEAR} {SITE_NAME}. Tous droits réservés.
      </p>
    </footer>
  );
}
