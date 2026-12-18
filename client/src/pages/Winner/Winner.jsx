import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiAward,
  FiCheckCircle,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiCopy,
  FiRefreshCw,
  FiSearch,
} from "react-icons/fi";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import { Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { Skeleton } from "../../components/ui/Skeleton";
import Standings from "../Heist/Standings";
import { imgUrl } from "../../lib/api";
import { getTopClans } from "../../lib/clans";
import { getCompletedHeists, getHeistLeaderboard } from "../../lib/heists";
import styles from "./Winner.module.css";

function formatNum(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString() : "0";
}

function formatDate(value) {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function winnerName(heist) {
  return heist?.winner_full_name || heist?.winner_username || "Winner unavailable";
}

function clanInitial(name) {
  return String(name || "C").trim().slice(0, 1).toUpperCase();
}

export default function Winner() {
  const [loading, setLoading] = useState(true);
  const [rankedId, setRankedId] = useState(null);
  const [clansLoading, setClansLoading] = useState(true);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [topClans, setTopClans] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState(false);
  const [clansError, setClansError] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveQuery, setArchiveQuery] = useState("");
  const leaderboardRequest = useRef(0);
  const copyTimer = useRef(null);
  const archiveRef = useRef(null);
  const archiveSearchRef = useRef(null);

  const activeHeist = useMemo(() => {
    if (!completed.length) return null;
    return completed[Math.max(0, Math.min(activeIdx, completed.length - 1))] || null;
  }, [activeIdx, completed]);

  const filteredHeists = useMemo(() => {
    const query = archiveQuery.trim().toLowerCase();
    if (!query) return completed.map((heist, index) => ({ heist, index }));
    return completed
      .map((heist, index) => ({ heist, index }))
      .filter(({ heist }) =>
        [heist.name, winnerName(heist)].some((value) =>
          String(value || "").toLowerCase().includes(query),
        ),
      );
  }, [archiveQuery, completed]);

  const loadCompleted = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getCompletedHeists();
      const rows = Array.isArray(data?.heists) ? data.heists : [];
      setCompleted(rows);
      setActiveIdx(0);
    } catch (err) {
      console.error("Completed heists error:", err);
      setError(err?.response?.data?.message || "Unable to load completed heists.");
      setCompleted([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLeaderboard = useCallback(async (heistId) => {
    const request = ++leaderboardRequest.current;
    setLeaderboard([]);
    setLeaderboardError(false);
    if (!heistId) {
      setRankedId(heistId);
      setLeaderboard([]);
      return;
    }

    setRankedId(null);
    try {
      const data = await getHeistLeaderboard(heistId);
      if (request !== leaderboardRequest.current) return;
      setLeaderboard(Array.isArray(data?.leaderboard) ? data.leaderboard : []);
    } catch (err) {
      if (request !== leaderboardRequest.current) return;
      setLeaderboardError(true);
      console.warn("Winner leaderboard error:", err);
      setLeaderboard([]);
    } finally {
      if (request === leaderboardRequest.current) setRankedId(heistId);
    }
  }, []);

  const loadTopClans = useCallback(async () => {
    setClansLoading(true);
    setClansError(false);
    try {
      const data = await getTopClans({ limit: 10 });
      setTopClans(Array.isArray(data?.clans) ? data.clans : []);
    } catch (err) {
      setClansError(true);
      console.warn("Top clans error:", err);
      setTopClans([]);
    } finally {
      setClansLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompleted();
    loadTopClans();
  }, [loadCompleted, loadTopClans]);

  useEffect(() => {
    loadLeaderboard(activeHeist?.id);
  }, [activeHeist, loadLeaderboard]);

  useEffect(() => {
    setCopied(false);
    setCopyError(false);
    setArchiveOpen(false);
    setArchiveQuery("");
    return () => clearTimeout(copyTimer.current);
  }, [activeHeist?.id]);

  useEffect(() => {
    if (!archiveOpen) return undefined;

    const closeArchive = (event) => {
      if (!archiveRef.current?.contains(event.target)) setArchiveOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setArchiveOpen(false);
    };

    document.addEventListener("pointerdown", closeArchive);
    document.addEventListener("keydown", closeOnEscape);
    archiveSearchRef.current?.focus();
    return () => {
      document.removeEventListener("pointerdown", closeArchive);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [archiveOpen]);

  const copyWinner = async () => {
    if (!activeHeist) return;

    setCopyError(false);
    try {
      await navigator.clipboard.writeText(winnerName(activeHeist));
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(true);
      setCopied(false);
    }
  };

  const pending = loading || rankedId !== activeHeist?.id;
  const product = activeHeist?.reward_type === "product";
  const winner = winnerName(activeHeist);

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <header className={styles.title}>
          <div>
            <span className={styles.eyebrow}>Heist archive</span>
            <h1>Winners</h1>
          </div>
          <button type="button" onClick={() => { loadCompleted(); loadTopClans(); }} disabled={loading}>
            <FiRefreshCw /> Refresh
          </button>
        </header>

        <section className={styles.selectorRow} aria-label="Browse completed heists">
          <button
            type="button"
            className={styles.pageBtn}
            onClick={() => setActiveIdx((idx) => Math.max(0, idx - 1))}
            disabled={loading || activeIdx <= 0}
            aria-label="Previous completed heist"
          >
            <FiChevronLeft />
          </button>
          <div className={styles.selectorMid}>
            <div className={styles.eyebrow}>Completed heists {completed.length > 0 && `· ${activeIdx + 1} / ${completed.length}`}</div>
            {completed.length > 0 ? (
              <div ref={archiveRef}>
                <button
                  type="button"
                  className={styles.archiveTrigger}
                  aria-haspopup="listbox"
                  aria-expanded={archiveOpen}
                  aria-controls="winner-archive-options"
                  onClick={() => setArchiveOpen((open) => !open)}
                >
                  <span>
                    <strong>{activeHeist.name}</strong>
                    <small>Winner · {winnerName(activeHeist)}</small>
                  </span>
                  <FiChevronDown aria-hidden="true" />
                </button>
                {archiveOpen && (
                  <div className={styles.archiveMenu}>
                    <div className={styles.archiveSearch}>
                      <FiSearch aria-hidden="true" />
                      <input
                        ref={archiveSearchRef}
                        type="search"
                        value={archiveQuery}
                        onChange={(event) => setArchiveQuery(event.target.value)}
                        placeholder="Search heists or winners"
                        aria-label="Search completed heists"
                      />
                    </div>
                    <div className={styles.archiveOptions} id="winner-archive-options" role="listbox" aria-label="Completed heists">
                      {filteredHeists.length ? filteredHeists.map(({ heist, index }) => (
                        <button
                          type="button"
                          role="option"
                          aria-selected={index === activeIdx}
                          className={`${styles.archiveOption} ${index === activeIdx ? styles.archiveOptionActive : ""}`}
                          key={heist.id}
                          onClick={() => {
                            setActiveIdx(index);
                            setArchiveOpen(false);
                            setArchiveQuery("");
                          }}
                        >
                          <span className={styles.archiveOptionMark}>{index === activeIdx ? <FiCheckCircle /> : index + 1}</span>
                          <span>
                            <strong>{heist.name}</strong>
                            <small>{winnerName(heist)} · {formatDate(heist.updated_at)}</small>
                          </span>
                        </button>
                      )) : (
                        <div className={styles.archiveEmpty}>No matching heists found.</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : <div className={styles.selectorTitle}>{loading ? <Skeleton width="100%" height={63} /> : "No completed heist"}</div>}
            <div className={styles.selectorSub}>
              {loading ? <Skeleton /> : activeHeist ? `Completed ${formatDate(activeHeist.updated_at)}` : "Completed heists will appear here"}
            </div>
          </div>
          <button
            type="button"
            className={styles.pageBtn}
            onClick={() =>
              setActiveIdx((idx) => Math.min(completed.length - 1, idx + 1))
            }
            disabled={loading || !completed.length || activeIdx >= completed.length - 1}
            aria-label="Next completed heist"
          >
            <FiChevronRight />
          </button>
        </section>

        {error ? (
          <div className={styles.card} role="alert">{error} <button onClick={loadCompleted}>Try again</button></div>
        ) : !loading && !activeHeist ? (
          <div className={styles.card}>No completed heists yet. <Link to="/heist">Explore heists</Link></div>
        ) : (
          <>
            <section className={styles.spotlight} aria-busy={loading}>
              <div className={styles.person}>
                <span className={styles.eyebrow}><Trophy size={18} /> Official winner</span>
                <h2>{loading ? <Skeleton width="70%" /> : winner}</h2>
                {loading ? <div className={styles.byline}><Skeleton width="9em" /></div> : (
                  <div className={styles.byline}>
                    {activeHeist.winner_username && <span>@{activeHeist.winner_username}</span>}
                    {(activeHeist.winner_full_name || activeHeist.winner_username) && (
                      <button type="button" className={styles.copy} onClick={copyWinner}>
                        {copied ? <FiCheckCircle /> : <FiCopy />} {copied ? "Copied" : "Copy name"}
                      </button>
                    )}
                    {copyError && <span role="alert">Select the name to copy it manually.</span>}
                  </div>
                )}
              </div>
              <div className={styles.reward}>
                {loading ? <Skeleton width={62} height={62} /> : product && activeHeist.product?.primary_image ? (
                  <img src={imgUrl(activeHeist.product.primary_image)} alt="" />
                ) : <FiAward />}
                <div>
                  <span className={styles.eyebrow}>{product ? "Product prize" : "Prize"}</span>
                  <strong>{loading ? <Skeleton width="5em" /> : product ? activeHeist.product?.name || "Product reward" : `${formatNum(activeHeist.prize_cop_points)} CP`}</strong>
                </div>
              </div>
              <div className={styles.story}>
                {loading ? <><Skeleton width="60%" /><Skeleton width="10em" height={44} /></> : (
                  <>
                    <div>{activeHeist.description && <p>{activeHeist.description}</p>}
                      {activeHeist.countdown_ends_at && <small>Ended {formatDate(activeHeist.countdown_ends_at)}</small>}
                    </div>
                    <Link to={`/heist/${activeHeist.id}/leaderboard`}>View leaderboard <FiChevronRight /></Link>
                  </>
                )}
              </div>
            </section>
            {pending || (!leaderboardError && leaderboard.length) ? (
              <Standings key={activeHeist?.id} rows={pending ? [] : leaderboard} loading={pending} />
            ) : leaderboardError ? (
              <div className={styles.card} role="alert">Couldn’t load standings. <button onClick={() => loadLeaderboard(activeHeist.id)}>Try again</button></div>
            ) : <div className={styles.card}>No runs submitted.</div>}
          </>
        )}

        <section className={styles.card}>
          <h2>Top clans</h2>
          <p>Ranked by member wins across all heists</p>
            {clansLoading ? (
              <div className={styles.clanList}>
                {[0, 1, 2].map((item) => (
                  <div className={styles.clanRankCard} key={item}>
                    <Skeleton width={22} /><Skeleton round width={38} height={38} />
                    <Skeleton width="80%" /><Skeleton width={40} /><Skeleton width={48} />
                  </div>
                ))}
              </div>
            ) : clansError ? (
              <div className={styles.softNote} role="alert">Couldn’t load clans. <button onClick={loadTopClans}>Try again</button></div>
            ) : topClans.length ? (
              <div className={styles.clanList}>
                {topClans.map((clan) => (
                  <div className={styles.clanRankCard} key={clan.id}>
                    <div className={styles.clanRank}>#{clan.rank}</div>
                    <div className={styles.clanLogo}>
                      {clan.logo_url ? (
                        <img src={imgUrl(clan.logo_url)} alt="" />
                      ) : (
                        clanInitial(clan.name)
                      )}
                    </div>
                    <div className={styles.clanInfo}>
                      <div className={styles.clanName}>{clan.name}</div>
                      <div className={styles.clanMeta}>
                        {formatNum(clan.member_count)} members · Leader{" "}
                        {clan.leader_full_name || clan.leader_username || "Unavailable"}
                      </div>
                    </div>
                    <div className={styles.clanStats}>
                      <strong>{formatNum(clan.heist_wins)}</strong>
                      <span>wins</span>
                    </div>
                    <div className={styles.clanStats}>
                      <strong>{formatNum(clan.heist_prize_cop_points)}</strong>
                      <span>CP won</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.softNote}>No clan heist wins yet.</div>
            )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
