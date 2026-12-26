import { Link } from 'react-router-dom';

export function BrandLogo({ to = '/', variant = 'full', className = '', ...props }) {
  const image = <svg className="sc-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <path d="M20 2 37 11.5v17L20 38 3 28.5v-17L20 2Z" fill="#102B35" stroke="#20D9F2" strokeWidth="1.5" />
    <path d="m10 24 10-15 10 15h-6l-4-6-4 6h-6Z" fill="#20D9F2" />
    <path d="m13 28 7-4 7 4-7 4-7-4Z" fill="#81F0FF" />
  </svg>;
  return <Link to={to} className={`sc-brand ${className}`.trim()} aria-label="SmartCoach home" {...props}>
    {image}{variant === 'full' && <span>Smart<span>Coach</span></span>}
  </Link>;
}
