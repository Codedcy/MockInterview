import { NavLink, Link } from 'react-router-dom';
import { Icon } from '../icons/Icons';

const SCREENS = [
  { href: '/dashboard', icon: 'icon-dashboard', label: '首页概览', section: 'main' },
  { href: '/resumes', icon: 'icon-file', label: '简历管理', section: 'main' },
  { href: '/create-interview', icon: 'icon-plus', label: '创建面试', section: 'main' },
  { href: '/interview', icon: 'icon-message', label: '面试进行中', section: 'interview' },
  { href: '/report', icon: 'icon-clipboard', label: '面试报告', section: 'interview' },
  { href: '/library', icon: 'icon-book', label: '面经库', section: 'interview' },
];

export default function Sidebar() {
  let seenMain = false;
  let seenInterview = false;

  return (
    <nav className="sidebar">
      <Link to="/" className="text-lg font-display font-semibold tracking-[-0.015em] text-fg px-3 pb-6 border-b border-border-soft mb-2 no-underline block">
        Mock<span style={{color:'var(--color-accent)'}}>Interview</span>
      </Link>
      {SCREENS.map((s, i) => {
        let divider = null;
        if (s.section === 'main' && !seenMain) { seenMain = true; divider = <div className="text-xs font-semibold text-meta uppercase tracking-[0.06em] py-2 px-3">主导航</div>; }
        if (s.section === 'interview' && !seenInterview) {
          seenInterview = true;
          divider = <><div className="h-px bg-border-soft my-2" /><div className="text-xs font-semibold text-meta uppercase tracking-[0.06em] py-2 px-3">面试与复盘</div></>;
        }
        return (
          <div key={s.href}>
            {divider}
            <NavLink
              to={s.href}
              className={({isActive}) => `nav-item${isActive ? ' active' : ''}`}
            >
              <Icon name={s.icon} />
              {s.label}
            </NavLink>
          </div>
        );
      })}
    </nav>
  );
}
