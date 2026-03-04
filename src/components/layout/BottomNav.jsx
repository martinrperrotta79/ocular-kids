import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';

const navItems = [
  {
    to: '/',
    label: 'Inicio',
    icon: (active) => (
      <svg viewBox="0 0 24 24" width="22" height="22" fill={active ? '#4D96FF' : '#718096'}>
        <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
      </svg>
    )
  },
  {
    to: '/pacientes',
    label: 'Pacientes',
    icon: (active) => (
      <svg viewBox="0 0 24 24" width="22" height="22" fill={active ? '#4D96FF' : '#718096'}>
        <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
      </svg>
    )
  },
  {
    to: '/agenda',
    label: 'Agenda',
    icon: (active) => (
      <svg viewBox="0 0 24 24" width="22" height="22" fill={active ? '#4D96FF' : '#718096'}>
        <path d="M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z"/>
      </svg>
    )
  },
  {
    to: '/herramientas',
    label: 'Herramientas',
    icon: (active) => (
      <svg viewBox="0 0 24 24" width="22" height="22" fill={active ? '#4D96FF' : '#718096'}>
        <path d="M12 2l-5.5 9h11z M17.5 22a4.5 4.5 0 100-9 4.5 4.5 0 000 9z M3 13.5h8v8H3z"/>
      </svg>
    )
  },
  {
    to: '/mas',
    label: 'Más',
    icon: (active) => (
      <svg viewBox="0 0 24 24" width="22" height="22" fill={active ? '#4D96FF' : '#718096'}>
        <path d="M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
      </svg>
    )
  },
];

export default function BottomNav() {
  return (
    <nav className="bottom-nav">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) =>
            `bottom-nav-item ${isActive ? 'active' : ''}`
          }
        >
          {({ isActive }) => (
            <>
              <motion.div
                animate={isActive ? { y: -2 } : { y: 0 }}
                transition={{ duration: 0.2 }}
              >
                {item.icon(isActive)}
              </motion.div>
              <span>{item.label}</span>
              {isActive && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-8 h-1 rounded-full bg-azul"
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
