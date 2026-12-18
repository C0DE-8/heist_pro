import React, { useEffect, useState } from "react";
import { AnimatePresence, motion as Motion, useReducedMotion, useSpring } from "framer-motion";
import { FiArrowUpRight, FiEye, FiInfo, FiLock, FiPlay, FiPlus, FiX } from "react-icons/fi";
import styles from "./HeistCard.module.css";
import { imgUrl } from "../../lib/api";

const DEFAULT_HEIST_IMAGE = "/assets/m2-foods.png";
const JOIN_LOCK_BEFORE_END_MS = 2 * 60 * 1000;

function formatNum(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString() : "0";
}

function isJoinTimeLocked(heist) {
  const endTime = heist?.countdown_ends_at || heist?.ends_at;
  if (!endTime) return false;

  const endMs = new Date(endTime).getTime();
  return Number.isFinite(endMs) && endMs - Date.now() <= JOIN_LOCK_BEFORE_END_MS;
}

function getHeistUiState(heist, isLocked) {
  const hasSubmitted =
    Number(heist?.has_submitted) === 1 ||
    heist?.has_submitted === true ||
    heist?.participant_status === "submitted";
  const hasJoined =
    hasSubmitted ||
    Number(heist?.has_joined) === 1 ||
    heist?.has_joined === true ||
    heist?.participant_status === "joined";

  if (hasSubmitted) {
    return {
      label: "View",
      stateLabel: "Played",
      icon: FiEye,
      tone: styles.viewState,
    };
  }

  if (hasJoined) {
    return {
      label: "Play",
      stateLabel: "Joined",
      icon: FiPlay,
      tone: styles.playState,
    };
  }

  if (isLocked) {
    return {
      label: "Locked",
      stateLabel: "Locked",
      icon: FiLock,
      tone: styles.fullState,
      disabled: true,
    };
  }

  return {
    label: "Join",
    stateLabel: "Join first",
    icon: FiPlus,
    tone: styles.joinState,
  };
}

export default function HeistCard({ heist, onAction, isBusy }) {
  const magneticX = useSpring(0, { stiffness: 320, damping: 22 });
  const magneticY = useSpring(0, { stiffness: 320, damping: 22 });
  const [imageReady, setImageReady] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const isProduct = heist?.reward_type === "product";
  const imageSrc = isProduct && heist?.product?.primary_image ? imgUrl(heist.product.primary_image) : heist?.image || DEFAULT_HEIST_IMAGE;
  const title = heist?.name || "Heist";
  const totalParticipants = Number(heist?.total_participants || 0);
  const maxUsers = Number(heist?.max_users || 0);
  const hasMaxUsers = maxUsers > 0;
  const isFull = hasMaxUsers && totalParticipants >= maxUsers;
  const isLocked = isFull || isJoinTimeLocked(heist);
  const description =
    heist?.description || "Answer true or false questions, beat the clock, and climb the ranks.";
  const action = getHeistUiState(heist, isLocked);
  const ActionIcon = action.icon;

  const handleImageError = (event) => {
    if (event.currentTarget.src.endsWith(DEFAULT_HEIST_IMAGE)) {
      setImageReady(true);
      return;
    }
    event.currentTarget.src = DEFAULT_HEIST_IMAGE;
  };

  const trackSpotlight = (event) => {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const pointerX = (event.clientX - bounds.left) / bounds.width - 0.5;
    const pointerY = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty("--spot-x", `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty("--spot-y", `${event.clientY - bounds.top}px`);
    if (!prefersReducedMotion) {
      event.currentTarget.style.setProperty("--image-x", `${-pointerX * 14}px`);
      event.currentTarget.style.setProperty("--image-y", `${-pointerY * 14}px`);
    }
  };

  const resetCardTilt = (event) => {
    event.currentTarget.style.setProperty("--image-x", "0px");
    event.currentTarget.style.setProperty("--image-y", "0px");
  };

  useEffect(() => {
    if (!expanded) return undefined;

    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setExpanded(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [expanded]);

  const moveActionButton = (event) => {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    magneticX.set((event.clientX - bounds.left - bounds.width / 2) * 0.12);
    magneticY.set((event.clientY - bounds.top - bounds.height / 2) * 0.12);
  };

  const resetActionButton = () => {
    magneticX.set(0);
    magneticY.set(0);
  };

  return (
    <>
    <Motion.article
      layoutId={expanded ? undefined : `heist-card-${heist.id}`}
      className={styles.card}
      onPointerMove={trackSpotlight}
      onPointerLeave={resetCardTilt}
    >
      <img
        className={`${styles.image} ${imageReady ? styles.imageLoaded : ""}`}
        src={imageSrc}
        alt=""
        loading="lazy"
        onLoad={() => setImageReady(true)}
        onError={handleImageError}
      />
      <div className={styles.scrim} />

      <div className={styles.content}>
        <div className={styles.topRow}>
          <span className={styles.status}>{heist?.status || "pending"}</span>
          <span className={`${styles.userState} ${action.tone}`}>{action.stateLabel}</span>
        </div>

        <div className={styles.middle}>
          <h3>{title}</h3>
          <p>{description}</p>
          <button type="button" className={styles.expandButton} onClick={() => { setShowDetails(false); setExpanded(true); }}>
            <FiInfo /> Details <FiArrowUpRight />
          </button>
        </div>

        <div className={styles.bottom}>
          <div className={styles.moneyStack}>
            <div className={styles.prize}>
              <span>Prize</span>
              <strong>{isProduct ? heist?.product?.name || "Product reward" : `${formatNum(heist?.prize_cop_points)} CP`}</strong>
            </div>
            <div className={styles.entryFee}>
              <span>Entry fee</span>
              <strong>{formatNum(heist?.ticket_price)} CP</strong>
            </div>
          </div>

          <Motion.button
            type="button"
            className={styles.button}
            onClick={() => onAction?.(heist)}
            disabled={isBusy || action.disabled}
            style={{ x: magneticX, y: magneticY }}
            onPointerMove={moveActionButton}
            onPointerLeave={resetActionButton}
          >
            <Motion.span
              key={`${action.label}-${isBusy}`}
              initial={{ opacity: 0, scale: 0.7, rotate: -25 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 22 }}
            >
              <ActionIcon />
            </Motion.span>
            <span>{isBusy ? "Please wait" : action.label}</span>
          </Motion.button>
        </div>
      </div>
    </Motion.article>

    <AnimatePresence>
      {expanded ? (
        <Motion.div className={styles.expandOverlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setExpanded(false)}>
          <Motion.article
            layoutId={`heist-card-${heist.id}`}
            className={styles.expandedCard}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`${title} details`}
          >
            <img className={`${styles.expandedImage} ${imageReady ? styles.imageLoaded : ""}`} src={imageSrc} alt="" onLoad={() => setImageReady(true)} onError={handleImageError} />
            <div className={styles.expandedScrim} />
            <button type="button" className={styles.closeExpanded} onClick={() => setExpanded(false)} aria-label="Close heist details"><FiX /></button>
            {!showDetails ? (
              <section className={styles.mission}>
                <div className={styles.expandedTop}>
                  <span className={styles.status}>{heist?.status || "pending"}</span>
                  <span className={`${styles.userState} ${action.tone}`}>{action.stateLabel}</span>
                </div>
                <div className={styles.expandedCopy}>
                  <h2>{title}</h2>
                  <p>{description}</p>
                </div>
                <div className={styles.expandedPrizeRow}>
                  <div><span>Prize</span><strong>{isProduct ? heist?.product?.name || "Product reward" : `${formatNum(heist?.prize_cop_points)} CP`}</strong></div>
                  <div><span>Entry fee</span><strong>{formatNum(heist?.ticket_price)} CP</strong></div>
                </div>
                <div className={styles.expandedActions}>
                  <button type="button" className={styles.expandedPrimary} onClick={() => onAction?.(heist)} disabled={isBusy || action.disabled}>
                    <ActionIcon /> {isBusy ? "Please wait" : action.label}
                  </button>
                  <button type="button" className={styles.expandedSecondary} onClick={() => setShowDetails(true)}>Mission details <FiArrowUpRight /></button>
                </div>
              </section>
            ) : (
              <section className={styles.missionDetails}>
                <div className={styles.expandedTop}>
                  <span className={styles.detailsEyebrow}><FiInfo /> Mission details</span>
                  <span className={`${styles.userState} ${action.tone}`}>{action.stateLabel}</span>
                </div>
                <div className={styles.detailsBody}>
                  <h2>{title}</h2>
                  <p>{description}</p>
                  <dl>
                    <div><dt>Prize</dt><dd>{isProduct ? heist?.product?.name || "Product reward" : `${formatNum(heist?.prize_cop_points)} CP`}</dd></div>
                    <div><dt>Entry fee</dt><dd>{formatNum(heist?.ticket_price)} CP</dd></div>
                    <div><dt>Players joined</dt><dd>{formatNum(totalParticipants)}{hasMaxUsers ? ` / ${formatNum(maxUsers)}` : ""}</dd></div>
                    <div><dt>Mission status</dt><dd>{heist?.status || "pending"}</dd></div>
                  </dl>
                </div>
                <div className={styles.expandedActions}>
                  <button type="button" className={styles.expandedSecondary} onClick={() => setShowDetails(false)}>Back to mission</button>
                  <button type="button" className={styles.expandedPrimary} onClick={() => onAction?.(heist)} disabled={isBusy || action.disabled}>
                    <ActionIcon /> {isBusy ? "Please wait" : action.label}
                  </button>
                </div>
              </section>
            )}
          </Motion.article>
        </Motion.div>
      ) : null}
    </AnimatePresence>
    </>
  );
}
