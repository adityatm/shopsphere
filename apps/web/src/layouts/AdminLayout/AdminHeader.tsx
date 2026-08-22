import styles from "./AdminHeader.module.scss";

export default function AdminHeader() {
  return (
    <header className={styles.header}>
      <div>
        <h1>Dashboard</h1>
      </div>

      <div className={styles.actions}>
        <button type="button">Notifications</button>

        <div className={styles.profile}>
          <span className={styles.avatar}>A</span>

          <div>
            <strong>Admin</strong>
            <small>Administrator</small>
          </div>
        </div>
      </div>
    </header>
  );
}
