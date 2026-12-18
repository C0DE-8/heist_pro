import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiRefreshCw } from "react-icons/fi";
import { Trophy } from "lucide-react";
import Standings from "./Standings";
import { Skeleton } from "../../components/ui/Skeleton";
import board from "./Standings.module.css";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import { getHeistLeaderboard } from "../../lib/heists";
import styles from "./Heist.module.css";

function formatNum(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString() : "0";
}

export default function HeistLeaderboard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getHeistLeaderboard(id);
      setRows(Array.isArray(data?.leaderboard) ? data.leaderboard : []);
    } catch (err) {
      console.error("Load leaderboard error:", err);
      setError(err?.response?.data?.message || "Unable to load leaderboard.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const topRow = rows[0];
  const goBack = () => {
    if (Number(window.history.state?.idx) > 0) {
      navigate(-1);
      return;
    }
    navigate(`/heist/${id}`, { replace: true });
  };

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={board.tools}>
          <button type="button" className={styles.backBtn} onClick={goBack}>
            <FiArrowLeft /> Back
          </button>
          <button type="button" onClick={loadLeaderboard} disabled={loading}>
            <FiRefreshCw /> {loading ? "Updating…" : "Refresh"}
          </button>
        </div>

        <header className={board.heading}>
          <span>Heist #{id}</span>
          <h1>Leaderboard</h1>
          <p>The most correct answers take first place. Ties go to the fastest run, then the earliest submission.</p>
        </header>

        {error ? (
          <div className={styles.errorBox}>
            <span>{error}</span>
            <button type="button" onClick={loadLeaderboard}>
              Retry
            </button>
          </div>
        ) : null}

        {loading && !topRow && (
          <div className={board.leader} role="status" aria-label="Loading leader">
            <Trophy aria-hidden="true" />
            <div><Skeleton width="60%" height={28} /><p><Skeleton width="40%" /></p></div>
            <Skeleton round width={76} height={76} />
          </div>
        )}
        {topRow && (
          <section className={board.leader} aria-label="Current leader">
            <Trophy aria-hidden="true" />
            <div>
              <span>Current leader{Number(topRow.is_demo) === 1 ? " · Demo" : ""}</span>
              <h2>{topRow.username || "Player"}</h2>
              <p>{formatNum(topRow.correct_count)} correct · {formatNum(topRow.total_time_seconds)}s</p>
            </div>
            <strong className={board.ring} style={{ "--score": Math.min(100, Math.max(0, Number(topRow.score_percent) || 0)) + "%" }}>
              {formatNum(topRow.score_percent)}%
            </strong>
          </section>
        )}

        {loading || rows.length ? (
          <Standings key={id} rows={rows} loading={loading} />
        ) : !error && (
          <div className={styles.emptyState} role="status">
            No runs submitted yet.
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
