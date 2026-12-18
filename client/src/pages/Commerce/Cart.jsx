import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiArrowRight, FiShoppingCart, FiTrash2 } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import SkeletonGrid from "../../components/SkeletonGrid/SkeletonGrid";
import { useToast } from "../../components/Toast/ToastContext";
import { addCartItem, getCart, getProductWins, removeCartItem } from "../../lib/commerce";
import { imgUrl } from "../../lib/api";
import styles from "./Commerce.module.css";

export default function Cart() {
  const navigate = useNavigate();
  const toast = useToast();
  const swipeStartX = useRef(null);
  const [items, setItems] = useState([]); const [rewards, setRewards] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  const load = useCallback(async () => { setLoading(true); setError(""); try { const [data, wins] = await Promise.all([getCart(), getProductWins()]); setItems(data.items || []); setRewards((wins.rewards || []).filter((reward) => reward.status === "available")); } catch (err) { setError(err?.response?.data?.message || "Unable to load cart."); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const sortedItems = sortBy === "name" ? [...items].sort((left, right) => left.product_name.localeCompare(right.product_name)) : items;
  const remove = async (item) => { try { await removeCartItem(item.id); setItems((current) => current.filter((entry) => entry.id !== item.id)); toast.action("Product removed from cart.", "Undo", async () => { try { await addCartItem(item.entitlement_id); setItems((current) => [item, ...current]); toast.success("Product restored to cart."); } catch (err) { setError(err?.response?.data?.message || "Unable to restore product."); } }); } catch (err) { setError(err?.response?.data?.message || "Unable to remove product."); } };
  return <div className={styles.page}><Header /><main className={styles.main}>
    <div className={styles.heading}><FiShoppingCart /><div><p>Won products</p><h1>Your cart</h1></div></div>
    {error ? <div className={styles.error}>{error}</div> : null}
    {rewards.length ? <section className={styles.panel}><h2>Product rewards ready to claim</h2>{rewards.map((reward) => <div className={styles.review} key={reward.entitlement_id}><span>{reward.product_name} · {reward.heist_name}</span><button type="button" className={styles.link} onClick={async()=>{await addCartItem(reward.entitlement_id);await load();}}>Add to cart</button></div>)}</section> : null}
    <AnimatePresence initial={false} mode="wait">
      {loading ? (
        <motion.div key="cart-loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <SkeletonGrid count={2} />
        </motion.div>
      ) : items.length ? (
        <motion.div key="cart-items" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
          <label className={styles.sortControl}>Sort by<select value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="recent">Most recent</option><option value="name">Product name</option></select></label>
          <div className={styles.items}>
            <AnimatePresence initial={false} mode="sync">
              {sortedItems.map((item) => <motion.article layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8, scale: 0.98 }} transition={{ type: "spring", stiffness: 360, damping: 30 }} className={styles.item} key={item.id} onTouchStart={(event) => { swipeStartX.current = event.touches[0]?.clientX ?? null; }} onTouchEnd={(event) => { const endX = event.changedTouches[0]?.clientX; if (swipeStartX.current !== null && endX !== undefined && swipeStartX.current - endX > 80) remove(item); swipeStartX.current = null; }}>
                <img src={imgUrl(item.primary_image)} alt={item.product_name} />
                <div><small>Won from {item.heist_name}</small><h2>{item.product_name}</h2><p>{item.product_description}</p></div>
                <button type="button" className={styles.iconButton} onClick={() => remove(item)} aria-label={`Remove ${item.product_name}`}><FiTrash2 /></button>
              </motion.article>)}
            </AnimatePresence>
          </div>
          <button type="button" className={styles.primary} onClick={() => navigate("/checkout")}>Continue to checkout <FiArrowRight /></button>
        </motion.div>
      ) : (
        <motion.div key="cart-empty" className={styles.empty} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
          <FiShoppingCart /><h2>Your cart is empty</h2><p>Products you win from Product Heists can be added here.</p><button onClick={() => navigate("/heist")}>Browse Heists</button>
        </motion.div>
      )}
    </AnimatePresence>
  </main><Footer /></div>;
}
