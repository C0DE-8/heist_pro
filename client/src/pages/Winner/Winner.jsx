import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiAlertTriangle,
  FiAward,
  FiCheckCircle,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiCopy,
  FiRefreshCw,
  FiSearch,
  FiUsers,
} from "react-icons/fi";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import SkeletonGrid from "../../components/SkeletonGrid/SkeletonGrid";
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

function formatSeconds(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0s";
  if (n < 60) return `${n}s`;
  const minutes = Math.floor(n / 60);
  const seconds = n - minutes * 60;
  return `${minutes}m ${seconds}s`;
}

function winnerName(heist) {
  return heist?.winner_full_name || heist?.winner_username || "Winner unavailable";
}

function clanInitial(name) {
  return String(name || "C").trim().slice(0, 1).toUpperCase();
}

export default function Winner() {
  const [loading, setLoading] = useState(true);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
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

  const topFinishers = useMemo(
    () => leaderboard.slice(0, 3),
    [leaderboard],
  );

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
      setLeaderboardLoading(false);
      setLeaderboard([]);
      return;
    }

    setLeaderboardLoading(true);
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
      if (request === leaderboardRequest.current) setLeaderboardLoading(false);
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
  }, [activeHeist?.id, loadLeaderboard]);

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

  return (
    <div className={styles.page}>
      <div className={styles.bgGlow} aria-hidden="true">
        <svg className={styles.bgSvg} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="glow1" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.30" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="glow2" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="20%" cy="30%" r="320" fill="url(#glow1)" className={styles.pulse1} />
          <circle cx="80%" cy="70%" r="260" fill="url(#glow2)" className={styles.pulse2} />
        </svg>
      </div>

      <Header />

      <main>
      <section className={styles.hero}>
        <div className={styles.container}>
          <div className={styles.heroCard}>
            <div className={styles.heroTop}>
              <div className={styles.heroIcon}>
                <FiAward />
              </div>

              <div className={styles.heroMain}>
                <div className={styles.eyebrow}>THE WINNERS’ CIRCLE</div>
                <h1 className={styles.heroTitle}>Great plays. <span>Real wins.</span></h1>
                <div className={styles.heroSub}>
                  Every heist has a story. Meet the winners, explore the rewards, and see how the final standings unfolded.
                </div>

                <div className={styles.pills}>
                  <div className={styles.pill}>
                    <FiUsers />
                    <span>
                      Completed heists <b>{loading ? "…" : formatNum(completed.length)}</b>
                    </span>
                  </div>
                  <div className={styles.pillAlt}>
                    <FiCheckCircle />
                    <span>Final results</span>
                  </div>
                </div>
              </div>

              <div className={styles.heroActions}>
                <button type="button" className={styles.btnPrimary} onClick={loadCompleted} disabled={loading} aria-label="Refresh winners" title="Refresh winners">
                  <FiRefreshCw /> <span>Refresh</span>
                </button>
              </div>
            </div>

            <div className={styles.selectorRow}>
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
                <div className={styles.eyebrow}>Explore the archive {completed.length > 0 && `· ${activeIdx + 1} / ${completed.length}`}</div>
                {completed.length > 0 ? (
                  <div className={styles.archivePicker} ref={archiveRef}>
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
                ) : <div className={styles.selectorTitle}>{loading ? "Loading heists…" : "No completed heist"}</div>}
                <div className={styles.selectorSub}>
                  {activeHeist ? `Completed ${formatDate(activeHeist.updated_at)}` : "Completed heists will appear here"}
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
            </div>
          </div>
        </div>
      </section>

      <section className={styles.body}>
        <div className={styles.container}>
          {loading ? (
            <SkeletonGrid count={6} />
          ) : error ? (
            <div className={styles.stateCard}>
              <div className={styles.stateTop}>
                <div className={styles.stateIcon}>
                  <FiAlertTriangle />
                </div>
                <div>
                  <div className={styles.stateTitle}>Unable to load winners</div>
                  <div className={styles.stateSub}>{error}</div>
                </div>
              </div>
              <div className={styles.stateActions}>
                <button type="button" className={styles.btnPrimary} onClick={loadCompleted}>
                  Try again
                </button>
              </div>
            </div>
          ) : !activeHeist ? (
            <div className={styles.stateCard}>
              <div className={styles.stateTop}>
                <div className={styles.stateIcon}>
                  <FiAward />
                </div>
                <div>
                  <div className={styles.stateTitle}>No completed heists yet</div>
                  <div className={styles.stateSub}>
                    Once admins finalize heists, the winners will show here.
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className={styles.gridTop}>
                <div className={`${styles.card} ${styles.spotlight}`}>
                  <div className={styles.cardHeader}>
                    <div className={styles.spotlightLabel}><FiAward /> OFFICIAL WINNER <FiCheckCircle /></div>
                    <h2 className={styles.spotlightTitle}>A win worth celebrating.</h2>
                  </div>

                  <div className={styles.winnerRow}>
                    <div className={styles.avatarWrap}>
                      <div className={styles.avatarFallback}>
                        {String(winnerName(activeHeist)).slice(0, 1).toUpperCase()}
                      </div>
                    </div>

                    <div className={styles.winnerMain}>
                      <div className={styles.winnerName}>{winnerName(activeHeist)}</div>
                      <div className={styles.winnerSub}>
                        {activeHeist.winner_username ? `@${activeHeist.winner_username}` : "Username unavailable"}
                      </div>
                    </div>

                    <button type="button" className={styles.btnGhost} onClick={copyWinner}>
                      {copied ? <FiCheckCircle /> : <FiCopy />}
                      {copied ? "Copied" : "Copy name"}
                    </button>
                  </div>

                  <div className={styles.copyStatus} role="status">{copyError ? "Couldn’t copy. Please select and copy the name." : copied ? "Winner name copied to clipboard." : ""}</div>
                  <div className={styles.divider} />

                  <div className={styles.metaGrid}>
                    <div className={styles.metaItem}>
                      <div className={styles.metaLabel}>Prize</div>
                      <div className={styles.metaValue}>
                        {activeHeist.reward_type === "product" ? activeHeist.product?.name || "Product reward" : `${formatNum(activeHeist.prize_cop_points)} CP`}
                      </div>
                    </div>
                    <div className={styles.metaItem}>
                      <div className={styles.metaLabel}>Status</div>
                      <div className={styles.metaValue}>{activeHeist.status}</div>
                    </div>
                    <div className={styles.metaItem}>
                      <div className={styles.metaLabel}>Ended</div>
                      <div className={styles.metaValue}>{formatDate(activeHeist.countdown_ends_at)}</div>
                    </div>
                  </div>
                </div>

                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <div className={styles.eyebrow}>THE HEIST</div>
                    <h2 className={styles.cardTitle}>{activeHeist.name}</h2>
                    <div className={styles.cardSub}>Completed heist summary</div>
                  </div>

                  <div className={styles.storyWrap}>
                    <p className={styles.story}>
                      {activeHeist.description || "No description was added for this heist."}
                    </p>
                  </div>

                  <div className={styles.prizeRow}>
                    {activeHeist.reward_type === "product" && activeHeist.product?.primary_image ? <img className={styles.prizeImgFallback} src={imgUrl(activeHeist.product.primary_image)} alt={activeHeist.product.name} /> : <div className={styles.prizeImgFallback}>CP</div>}
                    <div className={styles.prizeText}>
                      <div className={styles.prizeTitle}>
                        {activeHeist.reward_type === "product" ? activeHeist.product?.name || "Product reward" : `${formatNum(activeHeist.prize_cop_points)} CopUpCoin`}
                      </div>
                      <div className={styles.prizeSub}>{activeHeist.reward_type === "product" ? "Physical product reward" : "Heist reward · CopUpCoin"}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.card}>
                <div className={styles.cardHeaderRow}>
                  <div>
                    <div className={styles.eyebrow}>THE FINAL STANDINGS</div>
                    <h2 className={styles.cardTitle}>Every second counts.</h2>
                    <div className={styles.cardSub}>
                      Ranked by correct answers, then total time, then submission time.
                    </div>
                  </div>
                  <div className={styles.badgeSoft}>{leaderboardLoading ? "Loading…" : `${leaderboard.length} submitted`}</div>
                </div>

                {leaderboardLoading ? (
                  <div className={styles.softNote}>Loading leaderboard...</div>
                ) : leaderboardError ? (
                  <div className={styles.softNote} role="alert">Couldn’t load the standings. <button className={styles.btnGhost} onClick={() => loadLeaderboard(activeHeist.id)}>Try again</button></div>
                ) : leaderboard.length ? (
                  <>
                    <div className={styles.podium} aria-label="Top three finishers">
                      {topFinishers.map((row, index) => (
                        <div className={styles.podiumCard} key={`podium-${row.rank}-${row.username}`}>
                          <span className={styles.podiumRank}>{index === 0 ? <FiAward /> : `#${row.rank}`}</span>
                          <div className={styles.podiumName}>{row.username || "Unknown"}</div>
                          <div className={styles.podiumMeta}>{formatNum(row.correct_count)} correct · {formatSeconds(row.total_time_seconds)}</div>
                        </div>
                      ))}
                    </div>
                    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Final leaderboard, scroll for all columns">
                    <table className={styles.table}>
                      <caption className={styles.srOnly}>Final leaderboard for {activeHeist.name}</caption>
                      <thead>
                        <tr>
                          <th scope="col">#</th>
                          <th scope="col">User</th>
                          <th scope="col">Correct</th>
                          <th scope="col">Wrong</th>
                          <th scope="col">Time</th>
                          <th scope="col">Submitted</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboard.map((row) => (
                          <tr className={Number(row.rank) === 1 ? styles.firstPlace : undefined} key={`${row.rank}-${row.username}-${row.submitted_at}`}>
                            <td className={styles.tdRank}>{row.rank}</td>
                            <td>{row.username || "Unknown"}</td>
                            <td>{formatNum(row.correct_count)}</td>
                            <td>{formatNum(row.wrong_count)}</td>
                            <td>
                              <span className={styles.timePill}>
                                <FiClock style={{ marginRight: 6 }} />
                                {formatSeconds(row.total_time_seconds)}
                              </span>
                            </td>
                            <td>{formatDate(row.submitted_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </>
                ) : (
                  <div className={styles.softNote}>No submitted leaderboard rows for this heist.</div>
                )}
              </div>

              <div className={styles.card}>
                <div className={styles.cardHeaderRow}>
                  <div>
                    <div className={styles.eyebrow}>STRONGER TOGETHER</div>
                    <h2 className={styles.cardTitle}>Clans making moves.</h2>
                    <div className={styles.cardSub}>
                      Across all heists · ranked by member wins
                    </div>
                  </div>
                  <div className={styles.badgeSoft}>{topClans.length} clans</div>
                </div>

                {clansLoading ? (
                  <div className={styles.clanList}>
                    {[0, 1, 2].map((item) => (
                      <div className={styles.clanSkeleton} key={item}>
                        <span />
                        <span />
                        <span />
                      </div>
                    ))}
                  </div>
                ) : clansError ? (
                  <div className={styles.softNote} role="alert">Couldn’t load clans. <button className={styles.btnGhost} onClick={loadTopClans}>Try again</button></div>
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
              </div>
            </>
          )}
        </div>
      </section>

      </main>
      <Footer />
    </div>
  );
}
