const paths = {
  arrow: <><path d="M4 12h15M13 6l6 6-6 6" /></>,
  up: <><path d="M12 19V5m-6 6 6-6 6 6" /></>,
  spark: <><path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" /></>,
  upload: <><path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4" /></>,
  code: <><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a16 16 0 0 1 0 18 16 16 0 0 1 0-18Z" /></>,
  bolt: <path d="m13 2-9 12h7l-1 8 10-13h-7z" />,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  award: <><circle cx="12" cy="9" r="6" /><path d="m8 14-2 8 6-3 6 3-2-8m-4-9 1 3 3 1-3 1-1 3-1-3-3-1 3-1z" /></>,
  chart: <><path d="M4 20h16M7 16v-5m5 5V5m5 11V8" /></>,
  play: <path d="m8 5 11 7-11 7z" />,
  pause: <><path d="M8 5v14m8-14v14" /></>,
  refresh: <><path d="M20 8a8 8 0 1 0 1 7M20 3v5h-5" /></>,
  menu: <><path d="M3 7h18M3 12h18M3 17h18" /></>,
  close: <><path d="m5 5 14 14M19 5 5 19" /></>,
  scan: <><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M3 12h18" /></>,
  window: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M6 6.5h1m2 0h1" /></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
};

export function Icon({ name, size = 20, className = '' }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.spark}</svg>;
}

export function BrandMark() {
  return <svg className="sc-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <path d="M20 2 37 11.5v17L20 38 3 28.5v-17L20 2Z" fill="#102B35" stroke="#20D9F2" strokeWidth="1.5" />
    <path d="m10 24 10-15 10 15h-6l-4-6-4 6h-6Z" fill="#20D9F2" />
    <path d="m13 28 7-4 7 4-7 4-7-4Z" fill="#81F0FF" />
  </svg>;
}

export function StageDiagram({ stage }) {
  const drawings = [
    <><rect x="33" y="22" width="94" height="61" rx="5" /><path d="M33 35h94M43 29h3m5 0h3M48 68l15-15 13 12 12-17 23 25" /><circle cx="102" cy="45" r="4" /></>,
    <><path d="M27 26h36v49H27zM36 36h18m-18 8h18m-18 8h12M70 50h16m-5-5 5 5-5 5" /><rect x="93" y="23" width="40" height="15" rx="3" /><rect x="93" y="43" width="40" height="15" rx="3" /><rect x="93" y="63" width="40" height="15" rx="3" /></>,
    <><rect x="25" y="22" width="78" height="58" rx="5" /><path d="m43 39-8 7 8 7m18-14 8 7-8 7m-9-17-5 20M35 66h48" /><path d="m112 42-8 15h11l-3 15 17-21h-12l4-9z" /></>,
    <><circle cx="79" cy="51" r="29" /><path d="M79 22a29 29 0 1 1-27 40M67 51l8 8 17-19M28 36h13m-13 9h10m-10 9h12m-12 9h8M118 39h14m-14 9h10m-10 9h14" /></>,
    <><rect x="22" y="37" width="31" height="30" rx="4" /><path d="M53 52h17m0-23v46m0-46h17m-17 23h17m-17 23h17" />
      {[29, 52, 75].map(y => <g key={y}><circle cx="98" cy={y} r="9" /><path d={`m94 ${y} 3 3 5-6`} /><path d={`M112 ${y}h17`} /></g>)}</>,
    <><circle cx="80" cy="51" r="30" /><ellipse cx="80" cy="51" rx="13" ry="30" /><path d="M50 51h60M55 36h50M55 66h50M23 51h17m80 0h17" /><circle cx="24" cy="51" r="3" /><circle cx="136" cy="51" r="3" /></>,
  ];
  return <svg className="sc-stage-diagram" viewBox="0 0 160 104" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{drawings[stage]}</svg>;
}

// Original vector artwork for the simulated reference website.
export function FormArtwork({ id = 'form' }) {
  return <svg className="sc-form-art" viewBox="0 0 340 260" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#9AF4ED" /><stop offset="1" stopColor="#48C8CC" /></linearGradient>
      <linearGradient id={`${id}-side`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#30A9B8" /><stop offset="1" stopColor="#146277" /></linearGradient>
      <linearGradient id={`${id}-front`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#62D5D5" /><stop offset="1" stopColor="#258694" /></linearGradient>
      <pattern id={`${id}-grid`} width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#78B9BF" strokeOpacity=".14" strokeWidth=".8" /></pattern>
    </defs>
    <rect width="340" height="260" fill={`url(#${id}-grid)`} />
    <path d="m18 207 151-79 157 77-151 54z" fill="#112B37" opacity=".55" />
    <path d="m48 185 119-63 126 61-121 64z" fill="#3C8C98" />
    <path d="m48 185 124 62v13L48 199z" fill="#246374" />
    <path d="m172 247 121-64v14l-121 63z" fill="#174859" />
    <path d="m91 146 72-38 72 36-72 39z" fill={`url(#${id}-top)`} />
    <path d="m91 146 72 37v39l-72-37z" fill={`url(#${id}-front)`} />
    <path d="m163 183 72-39v40l-72 38z" fill={`url(#${id}-side)`} />
    <path d="m122 92 49-26 49 25-49 27z" fill={`url(#${id}-top)`} />
    <path d="m122 92 49 26v61l-49-25z" fill={`url(#${id}-front)`} />
    <path d="m171 118 49-27v61l-49 27z" fill={`url(#${id}-side)`} />
    <path d="m145 51 26-14 27 14-27 14z" fill={`url(#${id}-top)`} />
    <path d="m145 51 26 14v42l-26-14z" fill={`url(#${id}-front)`} />
    <path d="m171 65 27-14v42l-27 14z" fill={`url(#${id}-side)`} />
    <path d="m91 146 72 37 72-39m-113-52 49 26 49-27m-75-40 26 14 27-14" stroke="#C3FFFF" strokeOpacity=".65" fill="none" />
    <path d="m97 157 59 30m-59-23 59 30m-59-23 59 30" stroke="#B2F8F2" strokeOpacity=".24" />
    <path d="M25 35h18m-9-9v18M296 50h14m-7-7v14" stroke="#73D6DD" strokeOpacity=".6" />
  </svg>;
}

export function SitePreview({ id = 'site', scanning = false, scanStep = 0 }) {
  return <div className={`sc-site-preview ${scanning ? 'is-scanning' : ''}`}>
    <div className="sc-site-nav"><strong><span className="sc-site-symbol">◈</span> Form Studio</strong><span className="sc-site-nav-links">Work &nbsp;&nbsp; Studio &nbsp;&nbsp; Contact</span></div>
    <div className="sc-site-body">
      <div className="sc-site-copy"><span>DESIGN / 001</span><strong>Shape the<br />digital space.</strong><i>Explore work <Icon name="arrow" size={10} /></i></div>
      <FormArtwork id={id} />
    </div>
    <AnimatePresence>
      {scanning && <motion.div key={scanStep} className="sc-scan-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
        <div className={`sc-scan-box sc-scan-box-${scanStep % 3}`} />
        <motion.div className="sc-scan-line" initial={{ top: '0%' }} animate={{ top: '100%' }} transition={{ duration: 1.75, ease: 'linear' }} />
      </motion.div>}
    </AnimatePresence>
  </div>;
}

export function BrowserBar({ label = 'form.studio / home' }) {
  return <div className="sc-browser-bar"><span className="sc-browser-dots"><i /><i /><i /></span><span className="sc-address"><Icon name="lock" size={11} />{label}</span><Icon name="window" size={14} /></div>;
}
import { AnimatePresence, motion } from 'framer-motion';

