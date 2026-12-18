import styles from "./Skeleton.module.css";

export function Skeleton({ width = "6em", height = "1em", round = false, className = "" }) {
  return <span aria-hidden="true" className={`${styles.bone} ${className}`}
    style={{ width, height, borderRadius: round ? "50%" : undefined }} />;
}

export function SkeletonRows({ count = 3, label = "Loading results", avatar = false, className = "" }) {
  return (
    <div className={styles.rows} role="status" aria-label={label}>
      {Array.from({ length: count }, (_, index) => (
        <div className={`${styles.row} ${className}`} key={index}>
          {avatar && <Skeleton round width={40} height={40} />}
          <div className={styles.copy}>
            <Skeleton width={index % 2 ? "48%" : "65%"} height={15} />
            <Skeleton width="82%" height={11} />
          </div>
          <Skeleton width="18%" height={26} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ columns, count = 4 }) {
  return Array.from({ length: count }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {Array.from({ length: columns }, (_, cell) => (
        <td key={cell}><Skeleton width={cell ? "65%" : "85%"} height={14} /></td>
      ))}
    </tr>
  ));
}
