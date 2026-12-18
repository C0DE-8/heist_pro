import { Skeleton } from "../../components/ui/Skeleton";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion as Motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  FiCopy,
  FiEye,
  FiEyeOff,
  FiAward,
  FiTarget,
  FiCreditCard,
  FiGift,
} from "react-icons/fi";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import DailyCheckInPrompt from "../../components/DailyCheckInPrompt/DailyCheckInPrompt";
import AnimatedNumber from "../../components/ui/AnimatedNumber";
import { getStoredToken } from "../../lib/auth";
import { getUserProfile } from "../../lib/users";
import { isWalletHidden, setWalletHidden, WALLET_HIDE_KEY, WALLET_VISIBILITY_EVENT } from "../../lib/walletVisibility";
import styles from "./Home.module.css";

import m1Img from "../../assets/m1.png";
import m2Img from "../../assets/m2.png";
import m4Img from "../../assets/m4.png";

function shortText(value, start = 6, end = 4) {
  const text = String(value || "");
  if (!text) return "Not assigned";
  if (text.length <= start + end + 3) return text;
  return `${text.slice(0, start)}...${text.slice(-end)}`;
}

export default function Home() {
  const navigate = useNavigate();
  const token = useMemo(() => getStoredToken(), []);

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState("");
  const [hideWallet, setHideWallet] = useState(
    () => isWalletHidden()
  );
  const [copied, setCopied] = useState("");

  const user = profileData?.user || null;
  const displayName = user?.full_name || user?.username || "Player";
  const copPoints = Number(user?.cop_point || 0);

  const loadProfile = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await getUserProfile();
      setProfileData(data);
    } catch (err) {
      console.error("Home profile error:", err);
      setError(err?.response?.data?.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    const syncVisibility = () => setHideWallet(isWalletHidden());
    const onStorage = (event) => event.key === WALLET_HIDE_KEY && syncVisibility();
    window.addEventListener("storage", onStorage);
    window.addEventListener(WALLET_VISIBILITY_EVENT, syncVisibility);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(WALLET_VISIBILITY_EVENT, syncVisibility);
    };
  }, []);

  const copyValue = async (label, value) => {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(label);
      setTimeout(() => setCopied(""), 1400);
    } catch {
      setCopied("");
    }
  };

  const toggleWalletVisibility = () => {
    setWalletHidden(!isWalletHidden());
  };

  const cards = [
    {
      id: 1,
      title: "Heist Arena",
      sub: "Join live missions",
      image: m1Img,
      action: () => navigate("/heist"),
    },
    {
      id: 2,
      title: "Winners",
      sub: "View latest results",
      image: m2Img,
      action: () => navigate("/winners"),
    },
    {
      id: 6,
      title: "How To Play",
      sub: "Learn the full flow",
      image: m4Img,
      action: () => navigate("/how-to-play"),
    },
  ];

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <section className={styles.hero}>
          <p className={styles.welcome}>Welcome back, {displayName}</p>

          <div className={styles.balanceRow}>
            <h1 className={styles.balance}>
              {loading ? <Skeleton /> : hideWallet ? "••••••" : <><AnimatedNumber value={copPoints} /> CP</>}
            </h1>

            <button
              type="button"
              className={styles.eyeBtn}
              onClick={toggleWalletVisibility}
              title={hideWallet ? "Show balance" : "Hide balance"}
            >
              <AnimatePresence mode="wait" initial={false}>
                <Motion.span
                  key={hideWallet ? "show" : "hide"}
                  initial={{ opacity: 0, rotate: -35, scale: 0.72 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 35, scale: 0.72 }}
                  transition={{ duration: 0.16 }}
                >
                  {hideWallet ? <FiEye /> : <FiEyeOff />}
                </Motion.span>
              </AnimatePresence>
            </button>
          </div>

          <div className={styles.topActionRow}>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => navigate("/account")}
            >
              <FiCreditCard />
              <span>Top up / Withdraw</span>
            </button>
          </div>

          <div className={styles.metaRow}>
            <button
              type="button"
              className={styles.metaBtn}
              onClick={() => copyValue("wallet", user?.wallet_address)}
            >
              <span>Wallet</span>
              <strong>{shortText(user?.wallet_address)}</strong>
              <FiCopy />
            </button>

            <button
              type="button"
              className={styles.metaBtn}
              onClick={() => copyValue("game id", user?.game_id)}
            >
              <span>Game ID</span>
              <strong>{shortText(user?.game_id)}</strong>
              <FiCopy />
            </button>
          </div>

          {copied ? <div className={styles.copied}>{copied} copied</div> : null}
        </section>

        <section className={styles.quickLinks}>
          <button type="button" className={styles.quickLink} onClick={() => navigate("/heist")}>
            <FiTarget />
            <span>Heist</span>
          </button>

          <button type="button" className={styles.quickLink} onClick={() => navigate("/account")}>
            <FiCreditCard />
            <span>Wallet</span>
          </button>

          <button type="button" className={styles.quickLink} onClick={() => navigate("/winners")}>
            <FiAward />
            <span>Winners</span>
          </button>

          <button type="button" className={styles.quickLink} onClick={() => navigate("/rewards")}>
            <FiGift />
            <span>Rewards</span>
          </button>
        </section>

        {error ? (
          <div className={styles.errorBox}>
            <span>{error}</span>
            <button type="button" onClick={loadProfile}>
              Retry
            </button>
          </div>
        ) : null}

        <DailyCheckInPrompt
          checkIn={profileData?.progress?.daily_check_in}
          onClaimed={loadProfile}
        />

        <section className={styles.cardList}>
          {cards.map((card) => (
            <button
              key={card.id}
              type="button"
              className={styles.card}
              onClick={card.action}
            >
              <div className={styles.cardImageWrap}>
                <img src={card.image} alt={card.title} className={styles.cardImage} />
              </div>

              <div className={styles.cardText}>
                <h3>{card.title}</h3>
                <p>{card.sub}</p>
              </div>
            </button>
          ))}
        </section>
      </main>

      <Footer />
    </div>
  );
}
