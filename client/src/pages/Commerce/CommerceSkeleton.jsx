import { Skeleton } from "../../components/ui/Skeleton";
import styles from "./Commerce.module.css";

function Product() {
  return (
    <div className={styles.item}>
      <Skeleton className={styles.productPlaceholder} width="100%" height="100%" />
      <div>
        <Skeleton width="55%" height={13} />
        <h2><Skeleton width="75%" /></h2>
        <Skeleton width="90%" height={14} />
      </div>
      <Skeleton width={40} height={40} className={styles.iconButton} />
    </div>
  );
}

export default function CommerceSkeleton({ view }) {
  return (
    <div className={styles.items} role="status" aria-label={`Loading ${view}`}>
      {view === "checkout" ? [1, 4, 2].map((fields, index) => (
        <div className={styles.panel} key={index}>
          <Skeleton width={140} height={24} />
          {Array.from({ length: fields }, (_, i) => (
            <div key={i}>
              <Skeleton width={100} height={14} />
              <Skeleton width="100%" height={46} />
            </div>
          ))}
        </div>
      )) : view === "orders" ? [1, 2, 3].map(i => (
        <div className={styles.orderLink} key={i}>
          <Skeleton width="45%" /><Skeleton width="25%" /><Skeleton width="60%" height={14} />
        </div>
      )) : view === "order" ? (
        <div className={styles.panel}>
          <Skeleton width="50%" height={22} />
          <Skeleton width="65%" /><Skeleton width="85%" /><Product />
        </div>
      ) : (
        <>
          <div className={styles.sortControl}><Skeleton width={150} height={38} /></div>
          <Product /><Product />
          <Skeleton width="100%" height={46} />
        </>
      )}
    </div>
  );
}
