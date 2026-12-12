import { NavLink } from 'react-router-dom'

const stroke = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

const HomeIcon = () => (
  <svg {...stroke}>
    <path d="M4 11l8-7 8 7" />
    <path d="M6 10v10h12V10" />
  </svg>
)

const BookIcon = () => (
  <svg {...stroke}>
    <path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3V4z" />
    <path d="M5 17a3 3 0 013-3h11" />
  </svg>
)

const UserIcon = () => (
  <svg {...stroke}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
  </svg>
)

const items = [
  { to: '/', label: 'الرئيسية', Icon: HomeIcon, end: true },
  { to: '/sections', label: 'الأقسام', Icon: BookIcon },
  { to: '/account', label: 'حسابي', Icon: UserIcon },
]

export default function Nav() {
  return (
    <nav className="nav" aria-label="التنقل الرئيسي">
      {items.map(({ to, label, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            'nav__link' + (isActive ? ' nav__link--active' : '')
          }
        >
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
