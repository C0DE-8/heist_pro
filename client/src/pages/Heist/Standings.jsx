import { useState } from "react";
import { FiChevronDown, FiClock, FiSearch } from "react-icons/fi";
import { Skeleton } from "../../components/ui/Skeleton";
import board from "./Standings.module.css";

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

export default function Standings({ rows, loading = false }) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const matches = rows.filter(row =>
    (row.username || "Player").toLowerCase().includes(search)
  );
  const pending = loading && !rows.length;
  return (
    <section className={board.ranks} aria-busy={loading}>
      <div className={board.controls}>
        <h2>Standings <span aria-live="polite">{pending ? <Skeleton width={44} /> : search ? `${matches.length} / ${rows.length}` : rows.length}</span></h2>
        <label>
          <FiSearch />
          <input type="search" aria-label="Find a player" placeholder="Find a player"
            disabled={pending} value={query} onChange={event => setQuery(event.target.value)} />
        </label>
      </div>
      <div className={board.columns} data-labels="" aria-hidden="true">
        <span>Rank</span><span>Player</span><span>Correct</span><span>Score</span><span>Time</span>
      </div>
      {pending && [0, 1, 2].map(index => (
        <div className={board.columns} key={index} aria-hidden="true" data-placeholder="">
          {[25, 110, 24, 38, 30, 14].map(width => <Skeleton key={width} width={width} height={16} />)}
        </div>
      ))}
      {matches.map(row => (
        <details key={row.rank} className={board.run} data-player={row.is_user || undefined}>
          <summary className={board.columns}>
            <b data-rank={row.rank}>#{formatNum(row.rank)}</b>
            <strong>{row.username || "Player"}</strong>
            <span aria-label={`${row.correct_count} correct`}>{formatNum(row.correct_count)}</span>
            <span>{formatNum(row.score_percent)}%</span>
            <span><FiClock /> {formatNum(row.total_time_seconds)}s</span>
            <FiChevronDown />
          </summary>
          <div className={board.breakdown}>
            <span>Wrong <b>{formatNum(row.wrong_count)}</b></span>
            {row.unanswered_count != null && <span>Unanswered <b>{formatNum(row.unanswered_count)}</b></span>}
            {row.submitted_at && <span>Submitted <b>{formatDate(row.submitted_at)}</b></span>}
          </div>
        </details>
      ))}
      {!pending && !matches.length && <p className={board.noMatch}>No players match your search.</p>}
    </section>
  );
}
