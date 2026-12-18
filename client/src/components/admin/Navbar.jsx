import { flushSync } from "react-dom";
import { createElement, useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Activity, BarChart3, Bell, Box, ChevronRight, CircleDollarSign, Coins,
  FlaskConical, Gift, LayoutDashboard, LogOut, Medal, Menu, Moon, Receipt,
  Shield, Sun, UserRound, Users, Wallet, X,
} from "lucide-react";
import { getAdminProfile } from "../../lib/admin";
import { clearAuthSession } from "../../lib/auth";
import "./admin.css";
import styles from "./Navbar.module.css";

const groups = [
  ["Overview", [
    ["Dashboard", "/admin-dashboard", LayoutDashboard],
    ["Analytics", "/admin/analytics", BarChart3],
    ["God Eyes", "/admin/god-eyes", Activity],
  ]],
  ["Community", [
    ["Users", "/admin/users", Users],
    ["Clans", "/admin/clans", Shield],
    ["Levels", "/admin/levels", Medal],
    ["Affiliate", "/admin/referral", Gift],
    ["Alerts", "/admin/notifications", Bell],
  ]],
  ["Heists", [
    ["Heists", "/admin/heists", FlaskConical],
    ["Product bank", "/admin/heists/product-bank", Box],
  ]],
  ["Finance", [
    ["Transactions", "/admin/transactions", Wallet],
    ["Receipts", "/admin/receipts", Receipt],
    ["Coins", "/admin/coins", Coins],
    ["Payouts", "/admin/payouts", CircleDollarSign],
  ]],
];

const themeKey = "copup-admin-theme";

export default function AdminNavbar({ admin: adminProp }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const drawer = useRef(null);
  const themeTransition = useRef(null);
  const [loaded, setLoaded] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem(themeKey) === "light" ? "light" : "dark");
  const admin = adminProp || loaded;
  const name = admin?.full_name || admin?.username || admin?.email || "Profile";
  const light = theme === "light";

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.adminTheme = theme;
    localStorage.setItem(themeKey, theme);
    return () => { delete root.dataset.adminTheme; };
  }, [theme]);

  useEffect(() => {
    if (adminProp) return;
    let mounted = true;
    getAdminProfile().then(data => {
      if (mounted) setLoaded(data?.admin);
    }).catch(() => {});
    return () => { mounted = false; };
  }, [adminProp]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1280px)");
    const closeMenu = () => drawer.current?.close();
    desktop.addEventListener("change", closeMenu);
    return () => desktop.removeEventListener("change", closeMenu);
  }, []);

  const close = () => drawer.current?.close();
  const brand = (
    <NavLink to="/admin-dashboard" className={styles.brand} onClick={close}>
      <span>CopUpBid</span><small>Admin</small>
    </NavLink>
  );
  function switchTheme(event) {
    themeTransition.current?.skipTransition();
    const next = light ? "dark" : "light";
    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTheme(next);
      return;
    }

    const button = event.currentTarget.getBoundingClientRect();
    const x = event.detail ? event.clientX : button.left + button.width / 2;
    const y = event.detail ? event.clientY : button.top + button.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const root = document.documentElement;
    root.style.setProperty("--theme-origin", `${x}px ${y}px`);
    root.style.setProperty("--theme-radius", `${radius}px`);
    const transition = document.startViewTransition(() => flushSync(() => setTheme(next)));
    themeTransition.current = transition;
    transition.finished.finally(() => {
      if (themeTransition.current === transition) {
        themeTransition.current = null;
        root.style.removeProperty("--theme-origin");
        root.style.removeProperty("--theme-radius");
      }
    });
  }

  const toggle = (
    <button type="button" className={styles.icon} onClick={switchTheme}
      title={light ? "Switch to dark mode" : "Switch to light mode"}
      aria-label={light ? "Switch to dark mode" : "Switch to light mode"}>
      {light ? <Moon /> : <Sun />}
    </button>
  );
  const navigation = (
    <nav className={styles.navigation} aria-label="Admin">
      {groups.map(([group, items]) => (
        <section key={group}>
          <h2>{group}</h2>
          {items.map(([label, path, Icon]) => (
            <NavLink key={path} to={path} onClick={close}
              end={path === "/admin/heists" && pathname.startsWith("/admin/heists/product-bank")}>
              {createElement(Icon)}{label}<ChevronRight />
            </NavLink>
          ))}
        </section>
      ))}
    </nav>
  );
  const account = (
    <div className={styles.account}>
      <NavLink to="/admin/profile" onClick={close} aria-label="Admin profile" title={name}>
        <UserRound /><span>{name}</span>
      </NavLink>
      <button type="button" className={styles.icon} title="Log out" aria-label="Log out"
        onClick={() => { clearAuthSession(); navigate("/login"); }}><LogOut /></button>
    </div>
  );

  return (
    <>
      <header className={styles.mobile}>
        {brand}{toggle}
        <button type="button" className={styles.icon} aria-label="Open menu" aria-haspopup="dialog"
          onClick={() => drawer.current.showModal()}><Menu /></button>
      </header>
      <aside className={styles.rail}>
        <div className={styles.top}>{brand}{toggle}</div>
        {navigation}{account}
      </aside>
      <dialog ref={drawer} className={styles.drawer} aria-label="Admin menu"
        onClick={event => { if (event.target === event.currentTarget) close(); }}>
        <div className={styles.inner}>
          <div className={styles.top}>{brand}
            <button type="button" className={styles.icon} aria-label="Close menu" onClick={close}><X /></button>
          </div>
          {navigation}{account}
        </div>
      </dialog>
    </>
  );
}
