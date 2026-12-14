import styles from "./loading.module.css";

export default function Loading(){
  return <main className={styles.wrap} aria-label="CreatorCrew is preparing this workspace" aria-busy="true">
    <div className={styles.head}><span/><span/><span/></div>
    <section className={styles.hero}><div className={styles.kicker}/><div className={styles.title}/><div className={styles.copy}/></section>
    <section className={styles.grid}><article/><article/><article/><article/></section>
    <p className={styles.note}><i/>Your crew is preparing the next step</p>
  </main>
}
