import { Reveal } from "@/components/fx";
import styles from "./divider.module.css";

/**
 * Divisor entre seções: um fio com o gradiente-assinatura que se desenha ao
 * entrar na tela, com um pulso percorrendo. Decorativo.
 */
export function SectionDivider({ flip }: { flip?: boolean }) {
  return (
    <div aria-hidden="true" className="container-page">
      <Reveal variant="clip" duration={1.4} amount={0.5}>
        <div className={`${styles.line} ${flip ? styles.flip : ""}`}>
          <span className={styles.pulse} />
          <span className={styles.node} />
        </div>
      </Reveal>
    </div>
  );
}
