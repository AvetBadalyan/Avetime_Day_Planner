import { Link, Outlet } from "react-router-dom";
import { ThemeToggle } from "../ThemeToggle/ThemeToggle";
import styles from "./AppLayout.module.css";

export function AppLayout() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link to="/" className={styles.brand}>
          Avetime<span className={styles.brandAccent}>.</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <p>
          React · TypeScript · Redux Toolkit ·{" "}
          <a
            href="https://github.com/AvetBadalyan/Avetime_Day_Planner"
            target="_blank"
            rel="noreferrer"
          >
            Source
          </a>
        </p>
      </footer>
    </div>
  );
}
