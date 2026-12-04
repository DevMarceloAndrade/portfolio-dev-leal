import { Reveal } from "@/components/fx";
import styles from "./divider.module.css";

/**
 * Divisor entre seções: um fio neutro que se desenha ao entrar na tela, com um nó
 * lima. Decorativo.
 */
export function SectionDivider({ flip }: { flip?: boolean }) {
  return (
    <div aria-hidden="true" className="container-page">
      <Reveal variant="clip" duration={1} amount={0.5}>
        <div className={`${styles.line} ${flip ? styles.flip : ""}`}>
          <span className={styles.node} />
        </div>
      </Reveal>
    </div>
  );
}
