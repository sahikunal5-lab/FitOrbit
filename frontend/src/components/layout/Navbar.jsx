import { useEffect, useState } from "react";

import {
  Link,
  NavLink,
  useLocation,
} from "react-router-dom";

import { useSelector } from "react-redux";

import {
  Menu,
  X,
} from "lucide-react";

import { OrbitLogo } from "../ui/Icons";

import {
  selectUser,
  selectAuthStatus,
} from "../../features/auth/authSlice";

import AccountMenu from "./AccountMenu";
import ThemeToggle from "./ThemeToggle";



const anchorLinks = [
  { label: "Features", href: "/#features" },
  { label: "About", href: "/#about" },
  { label: "Why Us", href: "/#why-us" },
  { label: "Contact", href: "/#contact" },
];




export default function Navbar() {

  const user = useSelector(selectUser);
  const status = useSelector(selectAuthStatus);

  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const { pathname, hash, key } = useLocation();



  useEffect(() => {

    if (pathname !== "/" || !hash) return;

    const frameId = requestAnimationFrame(() => {

      const section = document.getElementById(
        hash.slice(1)
      );

      section?.scrollIntoView({
        behavior: "auto",
        block: "start",
      });

    });

    return () => cancelAnimationFrame(frameId);

  }, [pathname, hash, key]);


  return (
    <header className="site-header">

      <div className="container navbar">


       

        <Link
          className="brand"
          to="/"
          onClick={closeMenu}
          aria-label="FitOrbit home"
        >

          <OrbitLogo
            className="fo-icon--logo"
            aria-hidden="true"
          />

          <span>
            Fit<span>Orbit</span>
          </span>

        </Link>


       

        <div
          id="primary-navigation"
          className={`nav-content ${
            menuOpen ? "nav-content--open" : ""
          }`}
        >

          <nav
            className="nav-links"
            aria-label="Main navigation"
          >

            <NavLink
              to="/"
              end
              onClick={closeMenu}
            >
              Home
            </NavLink>


            

            {anchorLinks.map((item) => (

              <Link
                key={item.href}
                to={item.href}
                onClick={closeMenu}
              >
                {item.label}
              </Link>

            ))}

          </nav>



          {status === "unauthenticated" && (

            <div className="nav-actions">

              <Link
                to="/login"
                className="button button--outline"
                onClick={closeMenu}
              >
                Login
              </Link>

              <Link
                to="/signup"
                className="button button--green"
                onClick={closeMenu}
              >
                Sign Up
              </Link>

            </div>

          )}

        </div>




        <div className="fo-navbar-controls">


    

          <ThemeToggle />



          {status === "loading" && (

            <span
              className="fo-session-status"
              role="status"
            >
              Checking session...
            </span>

          )}




          {status === "authenticated" && (

            <AccountMenu
              user={user}
              closeMobileMenu={closeMenu}
            />

          )}


      

          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={
              menuOpen
                ? "Close navigation"
                : "Open navigation"
            }
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() =>
              setMenuOpen((open) => !open)
            }
          >

            {menuOpen
              ? <X size={24} aria-hidden="true" />
              : <Menu size={24} aria-hidden="true" />}

          </button>

        </div>

      </div>

    </header>
  );
}