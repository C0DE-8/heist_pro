import { Skeleton } from "../../components/ui/Skeleton";
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiAward, FiClock, FiTarget } from "react-icons/fi";
import board from "./Standings.module.css";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import LevelProgressBar from "../../components/LevelProgressBar/LevelProgressBar";
import { getHeistResult } from "../../lib/heists";
import { addCartItem } from "../../lib/commerce";
import ProductGallery from "../../components/ProductGallery/ProductGallery";
import { getUserProgress } from "../../lib/levels";
import styles from "./Heist.module.css";

function formatNum(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString() : "0";
}

function formatDate(value) {
  if (!value) return "Pending";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Pending";
  return date.toLocaleString();
}

export default function HeistResult() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);

  const loadResult = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [result, progressResult] = await Promise.all([
        getHeistResult(id),
        getUserProgress().catch(() => null),
      ]);
      setData(result);
      setProgress(progressResult);
    } catch (err) {
      console.error("Load result error:", err);
      setError(err?.response?.data?.message || "Unable to load result.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadResult();
  }, [loadResult]);

  const result = data?.result;
  const winner = data?.winner;
  const isProduct = winner?.reward_type === "product";
  const addToCart = async () => {
    if (!winner?.entitlement_id || adding) return;
    setAdding(true); setError("");
    try { await addCartItem(winner.entitlement_id); navigate("/cart"); }
    catch (err) { setError(err?.response?.data?.message || "Unable to add product to cart."); }
    finally { setAdding(false); }
  };

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={board.tools}>
          <button type="button" className={styles.backBtn} onClick={() => navigate("/heist")}>
            <FiArrowLeft /> Heists
          </button>
          <button type="button" onClick={() => navigate(`/heist/${id}/leaderboard`)}>
            <FiAward /> Leaderboard
          </button>
        </div>
        <header className={board.heading}>
          <span>Heist #{id}</span>
          <h1>Your result</h1>
        </header>

        {error ? (
          <div className={styles.errorBox}>
            <span>{error}</span>
            <button type="button" onClick={loadResult}>
              Retry
            </button>
          </div>
        ) : null}

        <section className={styles.resultPanel}>
          {loading ? (
            <>
              <div className={board.resultStats} role="status" aria-label="Loading result">
                {[1, 2, 3].map(index => <div key={index}><Skeleton /><Skeleton width={48} height={30} /></div>)}
              </div>
              <div className={styles.metaGrid}>
                {[1, 2, 3].map(index => <div key={index}><Skeleton width="60%" /></div>)}
              </div>
            </>
          ) : result ? (
            <>
              <div className={board.resultStats}>
                <div>
                  <span>Correct</span>
                  <strong>{formatNum(result.correct_count)}</strong>
                </div>
                <div>
                  <span>Wrong</span>
                  <strong>{formatNum(result.wrong_count)}</strong>
                </div>
                <div>
                  <span>Unanswered</span>
                  <strong>{formatNum(result.unanswered_count)}</strong>
                </div>
              </div>

              <div className={styles.metaGrid}>
                <div>
                  <FiTarget />
                  <span>{formatNum(result.score_percent)}% score</span>
                </div>
                <div>
                  <FiClock />
                  <span>{formatNum(result.total_time_seconds)} seconds</span>
                </div>
                <div>
                  <FiAward />
                  <span>Submitted {formatDate(result.submitted_at)}</span>
                </div>
              </div>

              {winner ? (
                <div className={styles.winnerBox}>
                  <span>Winner</span>
                  <strong>{winner.username || `User #${winner.user_id}`} won {isProduct ? winner.product?.name || "a product" : `${formatNum(winner.prize_cop_points)} CP`}</strong>
                  {isProduct && winner.product ? <div>
                    <ProductGallery product={winner.product} />
                    {winner.entitlement_id && winner.entitlement_status !== "ordered" ? <button type="button" className={styles.primaryBtn} onClick={addToCart} disabled={adding || winner.entitlement_status === "in_cart"}>{winner.entitlement_status === "in_cart" ? "Already in cart" : adding ? "Adding..." : "Add product to cart"}</button> : null}
                    {winner.entitlement_status === "ordered" ? <button type="button" className={styles.primaryBtn} onClick={() => navigate("/orders")}>View order</button> : null}
                  </div> : null}
                </div>
              ) : null}
            </>
          ) : !error && (
            <div className={styles.emptyState}>No submitted result found.</div>
          )}
        </section>

        <LevelProgressBar
          loading={loading}
          progress={progress}
          compact
          onLevels={() => navigate("/levels")}
          onRewards={() => navigate("/rewards")}
        />
      </main>

      <Footer />
    </div>
  );
}
