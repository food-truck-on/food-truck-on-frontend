import { splitPending, type LegalBlock, type LegalDoc } from "./legal";
import styles from "./legal.module.css";

/**
 * 이용약관 · 개인정보처리방침 화면. 서버 컴포넌트라 정적 HTML로 나간다(웹 · 앱인토스 빌드 모두).
 * 불러오는 데이터가 없어 로딩·에러·빈 상태가 없다.
 *
 * 아직 받지 못한 사실(legal.ts `pending`)은 눈에 띄게 표시한다. 그대로 배포되지 않게 하려는 것이다.
 */
export function LegalDocument({ doc }: { doc: LegalDoc }) {
  return (
    <main className={styles.screen}>
      <article className={styles.doc}>
        <header className={styles.header}>
          <h1 className={styles.title}>{doc.title}</h1>
          <p className={styles.date}>
            시행일 <Text value={doc.effectiveDate} />
          </p>
        </header>

        <p className={styles.paragraph}>
          <Text value={doc.intro} />
        </p>

        {doc.sections.map((section) => (
          <section key={section.heading} className={styles.section}>
            <h2 className={styles.heading}>{section.heading}</h2>
            {section.body.map((block, index) => (
              <Block key={index} block={block} />
            ))}
          </section>
        ))}
      </article>
    </main>
  );
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string") {
    return (
      <p className={styles.paragraph}>
        <Text value={block} />
      </p>
    );
  }
  return (
    <ul className={styles.list}>
      {block.list.map((item) => (
        <li key={item}>
          <Text value={item} />
        </li>
      ))}
    </ul>
  );
}

function Text({ value }: { value: string }) {
  return splitPending(value).map((part, index) =>
    part.pending ? (
      <mark key={index} className={styles.pending}>
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
}
