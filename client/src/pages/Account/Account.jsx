import AnimatedNumber from "../../components/ui/AnimatedNumber";
import { Skeleton, SkeletonRows } from "../../components/ui/Skeleton";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FiArrowLeft, FiCheck, FiChevronDown, FiCopy, FiCreditCard, FiDownload, FiShield } from "react-icons/fi";
import Header from "../../components/Header/Header";
import Footer from "../../components/Footer/Footer";
import { useToast } from "../../components/Toast/ToastContext";
import { useWalletHidden } from "../../lib/walletVisibility";
import { getStoredToken } from "../../lib/auth";
import {
  getPayinRequests,
  getPaymentInfo,
  getPayoutBeneficiaries,
  getPayoutRequests,
  deletePayoutBeneficiary,
  savePayoutBeneficiary,
  submitPayinRequest,
  submitPayoutRequest,
} from "../../lib/transactions";
import { getFlutterwaveBanks, resolveFlutterwaveAccount } from "../../lib/flutterwave";
import { getUserProfile } from "../../lib/users";
import { isNativeMobile, pickNativeReceiptImage } from "../../lib/nativeNotifications";
import styles from "./Account.module.css";

function formatNum(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString() : "0";
}

function shortText(value, start = 8, end = 6) {
  const text = String(value || "");
  if (!text) return "Not assigned";
  if (text.length <= start + end + 3) return text;
  return `${text.slice(0, start)}...${text.slice(-end)}`;
}

function formatMoney(value, currency = "NGN") {
  const n = Number(value);
  return `${currency} ${Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "0"}`;
}

function formatAccountType(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  return text.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatDate(value) {
  if (!value) return "Not reviewed";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not reviewed";
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function statusClass(status) {
  const value = String(status || "pending").toLowerCase();
  if (value === "approved") return styles.approved;
  if (value === "rejected") return styles.rejected;
  return styles.pending;
}

const HISTORY_LIMIT = 5;
export default function Account() {
  const navigate = useNavigate();
  const toast = useToast();
  const location = useLocation();
  const token = useMemo(() => getStoredToken(), []);
  const selectedTab = new URLSearchParams(location.search).get("tab") || "topup";

  const activeTab = selectedTab === "withdraw" ? "withdraw" : "topup";
  const [profileData, setProfileData] = useState(null);
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [payins, setPayins] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [payinPagination, setPayinPagination] = useState(null);
  const [payoutPagination, setPayoutPagination] = useState(null);
  const [payinPage, setPayinPage] = useState(1);
  const [payoutPage, setPayoutPage] = useState(1);
  const [loading, setLoading] = useState(Boolean(token));
  const [payinsLoading, setPayinsLoading] = useState(Boolean(token));
  const [payoutsLoading, setPayoutsLoading] = useState(Boolean(token));
  const [transactionLoading, setTransactionLoading] = useState(false);
  const [payinStage, setPayinStage] = useState("idle");
  const [coinAmount, setCoinAmount] = useState("10");
  const [proofReference, setProofReference] = useState("");
  const [receiptFile, setReceiptFile] = useState(null);
  const [payinNote, setPayinNote] = useState("");
  const [withdrawForm, setWithdrawForm] = useState({
    cop_points: "",
    account_name: "",
    account_number: "",
    account_type: "bank_transfer",
    bank_name: "",
    bank_code: "",
    note: "",
  });
  const [banks, setBanks] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [beneficiariesLoading, setBeneficiariesLoading] = useState(false);
  const [savingBeneficiary, setSavingBeneficiary] = useState(false);
  const [deletingBeneficiaryId, setDeletingBeneficiaryId] = useState(null);
  const [bankSearch, setBankSearch] = useState("");
  const [bankDropdownOpen, setBankDropdownOpen] = useState(false);
  const [bankLoading, setBankLoading] = useState(false);
  const [resolvingAccount, setResolvingAccount] = useState(false);
  const [resolvedAccount, setResolvedAccount] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(null);
  const copyTimer = useRef(null);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const bankSelectRef = useRef(null);

  const user = profileData?.user || null;
  const hideWallet = useWalletHidden();
  const copPoints = Number(user?.cop_point || 0);
  const coinRate = paymentInfo?.coin_rate || null;
  const paymentAccount = paymentInfo?.payment_account || null;
  const rateCurrency = coinRate?.currency || "NGN";
  const withdrawAccountNumber = withdrawForm.account_number;
  const withdrawBankCode = withdrawForm.bank_code;
  const calculatedPayinAmount = useMemo(() => {
    const coins = Number(coinAmount);
    const unit = Number(coinRate?.unit);
    const price = Number(coinRate?.price);
    if (!Number.isFinite(coins) || !Number.isFinite(unit) || !Number.isFinite(price) || unit <= 0) {
      return 0;
    }
    return Number(((coins / unit) * price).toFixed(2));
  }, [coinAmount, coinRate]);
  const filteredBanks = useMemo(() => {
    const query = bankSearch.trim().toLowerCase();
    if (!query) return banks;
    return banks.filter((bank) => bank.name.toLowerCase().includes(query));
  }, [bankSearch, banks]);

  const loadProfile = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [profile, info] = await Promise.all([getUserProfile(), getPaymentInfo()]);
      setProfileData(profile);
      setPaymentInfo(info);
    } catch (err) {
      console.error("Account profile error:", err);
      setError(err?.response?.data?.message || "Unable to load account.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const loadPayins = useCallback(async () => {
    if (!token) return;

    setPayinsLoading(true);
    try {
      const data = await getPayinRequests({ page: payinPage, limit: HISTORY_LIMIT });
      setPayins(Array.isArray(data?.payins) ? data.payins : []);
      setPayinPagination(data?.pagination || null);
    } catch (err) {
      console.error("Pay-in history error:", err);
      setError(err?.response?.data?.message || "Unable to load pay-in history.");
    } finally {
      setPayinsLoading(false);
    }
  }, [payinPage, token]);

  const loadPayouts = useCallback(async () => {
    if (!token) return;

    setPayoutsLoading(true);
    try {
      const data = await getPayoutRequests({ page: payoutPage, limit: HISTORY_LIMIT });
      setPayouts(Array.isArray(data?.payouts) ? data.payouts : []);
      setPayoutPagination(data?.pagination || null);
    } catch (err) {
      console.error("Payout history error:", err);
      setError(err?.response?.data?.message || "Unable to load payout history.");
    } finally {
      setPayoutsLoading(false);
    }
  }, [payoutPage, token]);

  useEffect(() => {
    loadPayins();
  }, [loadPayins]);

  useEffect(() => {
    loadPayouts();
  }, [loadPayouts]);

  const loadBeneficiaries = useCallback(async () => {
    if (!token) return;
    setBeneficiariesLoading(true);
    try {
      const data = await getPayoutBeneficiaries();
      setBeneficiaries(Array.isArray(data?.beneficiaries) ? data.beneficiaries : []);
    } catch (err) {
      console.error("Payout beneficiaries error:", err);
      toast.error(err?.response?.data?.message || "Unable to load beneficiaries.");
    } finally {
      setBeneficiariesLoading(false);
    }
  }, [toast, token]);

  useEffect(() => {
    loadBeneficiaries();
  }, [loadBeneficiaries]);

  useEffect(() => {
    if (!token) return;

    let mounted = true;
    setBankLoading(true);
    getFlutterwaveBanks()
      .then((data) => {
        if (mounted) setBanks(Array.isArray(data?.banks) ? data.banks : []);
      })
      .catch((err) => {
        console.error("Flutterwave banks error:", err);
        if (mounted) setError(err?.response?.data?.message || "Unable to load banks.");
      })
      .finally(() => {
        if (mounted) setBankLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [token]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!bankSelectRef.current?.contains(event.target)) {
        setBankDropdownOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  useEffect(() => {
    if (!withdrawBankCode || !/^\d{10}$/.test(withdrawAccountNumber)) return undefined;
    if (
      resolvedAccount?.account_number === withdrawAccountNumber &&
      resolvedAccount?.bank_code === withdrawBankCode
    ) {
      return undefined;
    }

    let active = true;
    const timeoutId = window.setTimeout(async () => {
      setResolvingAccount(true);
      setResolvedAccount(null);

      try {
        const data = await resolveFlutterwaveAccount({
          account_bank: withdrawBankCode,
          account_number: withdrawAccountNumber,
        });
        if (!active) return;
        if (!data?.verified) {
          setWithdrawForm((prev) => ({ ...prev, account_name: "" }));
          toast.error(data?.message || "Unable to verify account.");
          return;
        }

        setResolvedAccount(data);
        setWithdrawForm((prev) => ({
          ...prev,
          account_name: data.account_name || "",
          account_number: data.account_number || prev.account_number,
        }));
      } catch (err) {
        if (!active) return;
        console.error("Resolve account error:", err);
        setWithdrawForm((prev) => ({ ...prev, account_name: "" }));
        toast.error(err?.response?.data?.message || "Unable to verify account.");
      } finally {
        if (active) setResolvingAccount(false);
      }
    }, 400);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [resolvedAccount, toast, withdrawAccountNumber, withdrawBankCode]);

  const copyValue = async (label, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
      clearTimeout(copyTimer.current);
      setCopied(label);
      copyTimer.current = setTimeout(() => setCopied(null), 1500);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Unable to copy ${label.toLowerCase()}.`);
    }
  };

  const changeTab = (tab) => {
    if (tab !== activeTab) navigate(`/account?tab=${tab}`, { replace: true });
  };

  const handleTabKey = (event) => {
    const { key, currentTarget } = event;
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
    event.preventDefault();
    const first = key === "Home" || (key !== "End" && activeTab === "withdraw");
    currentTarget.querySelectorAll("button")[first ? 0 : 1].focus();
    changeTab(first ? "topup" : "withdraw");
  };

  const chooseCoins = (coins) => {
    setCoinAmount(String(coins));
    setError("");
  };

  const chooseReceiptImage = async () => {
    if (!isNativeMobile()) return;

    try {
      const file = await pickNativeReceiptImage();
      if (file) {
        setReceiptFile(file);
        toast.success("Receipt image selected.");
      }
    } catch (err) {
      if (err?.message?.toLowerCase?.().includes("cancel")) return;
      console.error("Native receipt picker error:", err);
      toast.error("Unable to open camera or gallery.");
    }
  };

  const startTopup = async (event) => {
    event.preventDefault();
    if (transactionLoading) return;

    const coins = Number(coinAmount);
    if (!Number.isInteger(coins) || coins <= 0) {
      toast.error("Enter a valid coin amount.");
      return;
    }
    if (!paymentAccount) {
      toast.error("Payment details are not available yet.");
      return;
    }
    if (payinStage === "idle") {
      setPayinStage("ready");
      return;
    }
    if (!receiptFile) {
      toast.error("Upload your payment receipt.");
      return;
    }

    setTransactionLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("coin_amount", String(coins));
      formData.append("proof_reference", proofReference);
      formData.append("note", payinNote);
      formData.append("receipt", receiptFile);

      await submitPayinRequest(formData);
      setProofReference("");
      setReceiptFile(null);
      setPayinNote("");
      setPayinStage("success");
      setPayinPage(1);
      await loadPayins();
      toast.success("Pay-in request submitted.");
    } catch (err) {
      console.error("Pay-in request error:", err);
      toast.error(err?.response?.data?.message || "Unable to submit pay-in request.");
    } finally {
      setTransactionLoading(false);
    }
  };

  const requestWithdraw = async (event) => {
    event.preventDefault();
    if (transactionLoading) return;

    const points = Number(withdrawForm.cop_points);
    if (!Number.isInteger(points) || points <= 0) {
      toast.error("Enter a valid CopUpCoin amount.");
      return;
    }
    if (points > copPoints) {
      toast.error("You do not have enough CopUpCoin for this withdrawal.");
      return;
    }
    if (!withdrawForm.account_name || !withdrawForm.account_number || !withdrawForm.account_type) {
      toast.error("Add your payout account name, number, and type.");
      return;
    }
    const selectedBank = banks.find(
      (bank) => bank.name === withdrawForm.bank_name && bank.code === withdrawForm.bank_code
    );
    if (!selectedBank) {
      toast.error("Select your bank from the list.");
      return;
    }
    if (
      !resolvedAccount ||
      resolvedAccount.account_number !== withdrawForm.account_number ||
      resolvedAccount.bank_code !== withdrawForm.bank_code
    ) {
      toast.error(
        resolvingAccount
          ? "Please wait while the account name is checked."
          : "The account number could not be verified. Check the details and try again."
      );
      return;
    }

    setTransactionLoading(true);
    setError("");

    try {
      await submitPayoutRequest({
        ...withdrawForm,
        cop_points: points,
      });
      setWithdrawForm({
        cop_points: "",
        account_name: "",
        account_number: "",
        account_type: "bank_transfer",
        bank_name: "",
        bank_code: "",
        note: "",
      });
      setBankSearch("");
      setResolvedAccount(null);
      setPayoutPage(1);
      await Promise.all([loadProfile(), loadPayouts()]);
      toast.success("Withdrawal request submitted.");
    } catch (err) {
      console.error("Payout request error:", err);
      toast.error(err?.response?.data?.message || "Unable to submit payout request.");
    } finally {
      setTransactionLoading(false);
    }
  };

  const selectBeneficiary = (beneficiary) => {
    setWithdrawForm((prev) => ({
      ...prev,
      account_name: beneficiary.account_name,
      account_number: beneficiary.account_number,
      account_type: beneficiary.account_type || "bank_transfer",
      bank_name: beneficiary.bank_name,
      bank_code: beneficiary.bank_code,
    }));
    setBankSearch(beneficiary.bank_name);
    setBankDropdownOpen(false);
    setResolvedAccount({
      verified: true,
      account_name: beneficiary.account_name,
      account_number: beneficiary.account_number,
      bank_code: beneficiary.bank_code,
    });
    setError("");
  };

  const saveBeneficiary = async () => {
    if (!resolvedAccount || savingBeneficiary) return;
    setSavingBeneficiary(true);
    try {
      await savePayoutBeneficiary(withdrawForm);
      await loadBeneficiaries();
      toast.success("Beneficiary saved.");
    } catch (err) {
      console.error("Save beneficiary error:", err);
      toast.error(err?.response?.data?.message || "Unable to save beneficiary.");
    } finally {
      setSavingBeneficiary(false);
    }
  };

  const removeBeneficiary = async (beneficiary) => {
    if (deletingBeneficiaryId) return;
    if (!window.confirm(`Remove ${beneficiary.account_name} from your beneficiaries?`)) return;

    setDeletingBeneficiaryId(beneficiary.id);
    try {
      await deletePayoutBeneficiary(beneficiary.id);
      setBeneficiaries((prev) => prev.filter((item) => item.id !== beneficiary.id));
      toast.success("Beneficiary removed.");
    } catch (err) {
      console.error("Remove beneficiary error:", err);
      toast.error(err?.response?.data?.message || "Unable to remove beneficiary.");
    } finally {
      setDeletingBeneficiaryId(null);
    }
  };

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <button type="button" className={styles.backBtn} onClick={() => navigate("/dashboard")}>
          <FiArrowLeft />
          <span>Dashboard</span>
        </button>

        <section className={styles.hero} onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          const card = event.currentTarget;
          const bounds = card.getBoundingClientRect();
          card.style.setProperty("--x", `${event.clientX - bounds.left}px`);
          card.style.setProperty("--y", `${event.clientY - bounds.top}px`);
        }}>
          <div>
            <p className={styles.kicker}>CopUp Wallet</p>
            <h1 aria-label={hideWallet ? "Balance hidden" : loading ? "Loading balance" : `${formatNum(copPoints)} CP`}>
              {hideWallet ? "••••••" : loading ? (
                <Skeleton width="4em" />
              ) : (
                <><AnimatedNumber value={copPoints} /> CP</>
              )}
            </h1>
            <p className={styles.copy}>Available balance</p>
          </div>
          <div className={styles.walletLine}>
            <div>
              <small>Wallet address</small>
              {loading ? <Skeleton width="9em" /> : <span>{shortText(user?.wallet_address)}</span>}
            </div>
            <button type="button" onClick={() => copyValue("Wallet address", user?.wallet_address)}
              disabled={!user?.wallet_address} aria-label="Copy wallet address">
              <CopyIcon done={copied === "Wallet address"} />
            </button>
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.tabs} role="tablist" aria-label="Wallet action"
            data-tab={activeTab} onKeyDown={handleTabKey}>
            <button
              type="button"
              role="tab"
              id="tab-topup"
              aria-controls="wallet-action"
              aria-selected={activeTab === "topup"}
              tabIndex={activeTab === "topup" ? 0 : -1}
              onClick={() => changeTab("topup")}
            >
              <FiCreditCard />
              <span>Top up</span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-withdraw"
              aria-controls="wallet-action"
              aria-selected={activeTab === "withdraw"}
              tabIndex={activeTab === "withdraw" ? 0 : -1}
              onClick={() => changeTab("withdraw")}
            >
              <FiDownload />
              <span>Withdraw</span>
            </button>
          </div>

          <div className={styles.actionCard} role="tabpanel" id="wallet-action"
            aria-labelledby={`tab-${activeTab}`} data-tab={activeTab}>
            {activeTab === "topup" ? (
              <form className={styles.topupForm} onSubmit={startTopup}>
                <div>
                  <h2>Buy CopUpCoin</h2>
                  <p>
                    Choose an amount, transfer to the account shown, then upload your receipt.
                  </p>
                </div>

                <div className={styles.rateBox}>
                  <span>Rate</span>
                  <strong>
                    {loading ? <Skeleton /> : coinRate ? `${formatNum(coinRate.unit)} CP = ${formatMoney(coinRate.price, rateCurrency)}` : "Rate unavailable"}
                  </strong>
                  <button
                    type="button"
                    className={styles.amountCopy}
                    onClick={() => copyValue("Amount", calculatedPayinAmount)}
                    title="Copy amount"
                    disabled={!calculatedPayinAmount}
                  >
                    <span>Amount to pay</span>
                    <b key={calculatedPayinAmount}>{loading ? <Skeleton width="4em" /> : formatMoney(calculatedPayinAmount, rateCurrency)}</b>
                    <CopyIcon done={copied === "Amount"} />
                  </button>
                </div>

                <div className={styles.amountGrid}>
                  {[10, 25, 50, 100].map((coins) => (
                    <button
                      type="button"
                      key={coins}
                      aria-pressed={Number(coinAmount) === coins}
                      className={Number(coinAmount) === coins ? styles.selectedAmount : ""}
                      onClick={() => chooseCoins(coins)}
                    >
                      {formatNum(coins)} CP
                    </button>
                  ))}
                </div>

                <label className={styles.amountField}>
                  <span>Coins to buy</span>
                  <input
                    type="number"
                    min="1"
                    inputMode="numeric"
                    value={coinAmount}
                    onChange={(event) => {
                      setCoinAmount(event.target.value);
                      setError("");
                    }}
                    placeholder="Enter coin amount"
                    disabled={transactionLoading}
                  />
                </label>

                {payinStage === "idle" && (
                  <button type="submit" className={styles.payBtn} disabled={!paymentAccount || !calculatedPayinAmount}>
                    View payment details
                  </button>
                )}

                {payinStage === "success" ? (
                  <div className={styles.successBox}>
                    <strong>Request submitted</strong>
                    <span>Your payment is pending confirmation.</span>
                  </div>
                ) : null}

                {payinStage === "ready" || payinStage === "success" ? (
                  <div className={styles.paymentInfo}>
                    <span>Payment account</span>
                    {paymentAccount ? (
                      <React.Fragment>
                        <div className={styles.accountDetail}>
                          <span>Bank name</span>
                          <strong>{paymentAccount.bank_name || "Bank name not set"}</strong>
                        </div>
                        <div className={styles.accountDetail}>
                          <span>Account name</span>
                          <strong>{paymentAccount.account_name || "Account name not set"}</strong>
                        </div>
                        <div className={styles.accountDetail}>
                          <span>Account type</span>
                          <strong>{formatAccountType(paymentAccount.account_type) || "Not set"}</strong>
                        </div>
                        <span className={styles.accountNumberLabel}>Account number</span>
                        <div className={styles.copyAccount}>
                          <b>{paymentAccount.account_number}</b>
                          <button type="button" onClick={() => copyValue("Account number", paymentAccount.account_number)} title="Copy account number">
                            <CopyIcon done={copied === "Account number"} />
                          </button>
                        </div>
                      </React.Fragment>
                    ) : (
                      <strong>Payment details not set</strong>
                    )}
                  </div>
                ) : null}

                {payinStage === "ready" ? (
                  <React.Fragment>
                <label className={styles.amountField}>
                  <span>Payment reference</span>
                  <input
                    value={proofReference}
                    onChange={(event) => setProofReference(event.target.value)}
                    placeholder="Bank transfer reference"
                    disabled={transactionLoading}
                  />
                </label>

                <label className={styles.amountField}>
                  <span>Upload receipt</span>
                  {isNativeMobile() ? (
                    <button
                      type="button"
                      className={styles.secondaryAction}
                      onClick={chooseReceiptImage}
                      disabled={transactionLoading}
                    >
                      Choose receipt image
                    </button>
                  ) : (
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => setReceiptFile(event.target.files?.[0] || null)}
                      disabled={transactionLoading}
                    />
                  )}
                  {receiptFile ? <small>{receiptFile.name}</small> : null}
                </label>

                <label className={styles.amountField}>
                  <span>Note optional</span>
                  <textarea
                    value={payinNote}
                    onChange={(event) => setPayinNote(event.target.value)}
                    placeholder="Any extra details for admin"
                    disabled={transactionLoading}
                  />
                </label>

                <button type="submit" className={styles.payBtn} disabled={transactionLoading}>
                  {transactionLoading ? "Submitting..." : "Submit pay-in request"}
                </button>
                  </React.Fragment>
                ) : null}
              </form>
            ) : (
              <form className={styles.topupForm} onSubmit={requestWithdraw}>
                <div>
                  <h2>Request withdrawal</h2>
                  <p>
                    Your CopUpCoin is reserved when you submit a withdrawal. If admin rejects the
                    request, the reserved coins are returned to your balance.
                  </p>
                </div>

                {beneficiariesLoading ? (
                  <SkeletonRows label="Loading beneficiaries" avatar />
                ) : beneficiaries.length ? (
                  <div className={styles.beneficiarySection}>
                    <span className={styles.beneficiaryHeading}>Saved beneficiaries</span>
                    <div className={styles.beneficiaryList}>
                      {beneficiaries.map((beneficiary) => (
                        <div className={styles.beneficiaryCard} key={beneficiary.id}>
                          <button
                            type="button"
                            className={styles.beneficiaryPick}
                            onClick={() => selectBeneficiary(beneficiary)}
                            disabled={transactionLoading || Boolean(deletingBeneficiaryId)}
                          >
                            <strong>{beneficiary.account_name}</strong>
                            <span>
                              {beneficiary.bank_name} · {beneficiary.account_number}
                            </span>
                          </button>
                          <button
                            type="button"
                            className={styles.beneficiaryRemove}
                            onClick={() => removeBeneficiary(beneficiary)}
                            disabled={deletingBeneficiaryId === beneficiary.id}
                            aria-label={`Remove ${beneficiary.account_name}`}
                          >
                            {deletingBeneficiaryId === beneficiary.id ? "Removing..." : "Remove"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <label className={styles.amountField}>
                  <span>CopUpCoin amount</span>
                  <input
                    type="number"
                    min="1"
                    max={hideWallet ? undefined : copPoints || undefined}
                    inputMode="numeric"
                    value={withdrawForm.cop_points}
                    onChange={(event) =>
                      setWithdrawForm((prev) => ({ ...prev, cop_points: event.target.value }))
                    }
                    placeholder="Enter CP amount"
                    disabled={transactionLoading}
                  />
                </label>

                <label className={styles.amountField}>
                  <span>Account type</span>
                  <input
                    value={withdrawForm.account_type}
                    onChange={(event) =>
                      setWithdrawForm((prev) => ({ ...prev, account_type: event.target.value }))
                    }
                    placeholder="bank_transfer"
                    disabled={transactionLoading}
                  />
                </label>

                <div className={styles.amountField} ref={bankSelectRef}>
                  <span>Bank name</span>
                  <div className={styles.bankSelect}>
                    <input
                      value={bankSearch}
                      onChange={(event) => {
                        setBankSearch(event.target.value);
                        setBankDropdownOpen(true);
                        setWithdrawForm((prev) => ({
                          ...prev,
                          bank_name: "",
                          bank_code: "",
                          account_name: "",
                        }));
                        setResolvedAccount(null);
                      }}
                      onFocus={() => setBankDropdownOpen(true)}
                      placeholder={bankLoading ? "Loading banks..." : "Search Nigerian banks"}
                      disabled={transactionLoading || bankLoading}
                      role="combobox"
                      aria-expanded={bankDropdownOpen}
                      aria-controls="bank-options"
                      aria-autocomplete="list"
                      autoComplete="off"
                      required
                    />
                    {bankSearch && !transactionLoading ? (
                      <button
                        type="button"
                        className={styles.clearBankBtn}
                        onClick={() => {
                          setBankSearch("");
                          setBankDropdownOpen(true);
                          setWithdrawForm((prev) => ({
                            ...prev,
                            bank_name: "",
                            bank_code: "",
                            account_name: "",
                          }));
                          setResolvedAccount(null);
                        }}
                        aria-label="Clear selected bank"
                      >
                        x
                      </button>
                    ) : null}
                  </div>
                  {bankDropdownOpen && !transactionLoading ? (
                    <div className={styles.bankOptions} id="bank-options" role="listbox">
                      {filteredBanks.length ? (
                        filteredBanks.map((bank) => (
                          <button
                            type="button"
                            key={`${bank.code}-${bank.name}`}
                            className={
                              withdrawForm.bank_code === bank.code
                                ? styles.bankOptionSelected
                                : styles.bankOption
                            }
                            onMouseDown={(event) => {
                              event.preventDefault();
                              setWithdrawForm((prev) => ({
                                ...prev,
                                bank_name: bank.name,
                                bank_code: bank.code,
                                account_name: "",
                              }));
                              setBankSearch(bank.name);
                              setBankDropdownOpen(false);
                              setResolvedAccount(null);
                              setError("");
                            }}
                            role="option"
                            aria-selected={withdrawForm.bank_code === bank.code}
                          >
                            {bank.name}
                          </button>
                        ))
                      ) : (
                        <div className={styles.noBankResult}>No matching bank in list.</div>
                      )}
                    </div>
                  ) : null}
                </div>

                <label className={styles.amountField}>
                  <span>Account number</span>
                  <input
                    value={withdrawForm.account_number}
                    onChange={(event) => {
                      const accountNumber = event.target.value.replace(/\D/g, "").slice(0, 10);
                      setWithdrawForm((prev) => ({
                        ...prev,
                        account_number: accountNumber,
                        account_name: "",
                      }));
                      setResolvedAccount(null);
                    }}
                    placeholder="Account number"
                    inputMode="numeric"
                    maxLength={10}
                    disabled={transactionLoading}
                  />
                </label>

                <label className={styles.amountField}>
                  <span>Account name</span>
                  <input
                    value={withdrawForm.account_name}
                    readOnly
                    placeholder={resolvingAccount ? "Checking account..." : "Filled automatically"}
                    disabled={transactionLoading}
                  />
                </label>

                {resolvedAccount ? (
                  <button
                    type="button"
                    className={styles.saveBeneficiaryBtn}
                    onClick={saveBeneficiary}
                    disabled={savingBeneficiary || transactionLoading}
                  >
                    {savingBeneficiary ? "Saving beneficiary..." : "Save as beneficiary"}
                  </button>
                ) : null}

                <label className={styles.amountField}>
                  <span>Note optional</span>
                  <textarea
                    value={withdrawForm.note}
                    onChange={(event) =>
                      setWithdrawForm((prev) => ({ ...prev, note: event.target.value }))
                    }
                    placeholder="Any extra payout details"
                    disabled={transactionLoading}
                  />
                </label>

                <button type="submit" className={styles.payBtn} disabled={transactionLoading}>
                  {transactionLoading ? "Submitting..." : "Request withdrawal"}
                </button>
              </form>
            )}
          </div>
        </section>

        <section className={styles.historyGrid}>
          <TransactionHistory
            active={activeTab === "topup"}
            title="Pay-ins"
            loading={payinsLoading}
            rows={payins}
            pagination={payinPagination}
            onPrev={() => setPayinPage((page) => Math.max(1, page - 1))}
            onNext={() => setPayinPage((page) => page + 1)}
            renderRow={(item) => (
              <div className={styles.transactionRow} key={item.id}>
                <div>
                  <strong>{formatMoney(item.amount_ngn)}</strong>
                  <span>{formatNum(item.coin_amount)} CP · {formatDate(item.created_at)}</span>
                  {item.rejection_reason ? <em>{item.rejection_reason}</em> : null}
                </div>
                <span className={`${styles.statusBadge} ${statusClass(item.status)}`}>
                  {item.status}
                </span>
              </div>
            )}
          />

          <TransactionHistory
            active={activeTab === "withdraw"}
            title="Payouts"
            loading={payoutsLoading}
            rows={payouts}
            pagination={payoutPagination}
            onPrev={() => setPayoutPage((page) => Math.max(1, page - 1))}
            onNext={() => setPayoutPage((page) => page + 1)}
            renderRow={(item) => (
              <div className={styles.transactionRow} key={item.id}>
                <div>
                  <strong>{formatNum(item.cop_points)} CP</strong>
                  <span>{formatMoney(item.amount_ngn)} payout · {formatDate(item.created_at)}</span>
                  <span className={styles.payoutAccountLine}>
                    <b>Bank:</b> {item.bank_name || "Not set"} · <b>Name:</b>{" "}
                    {item.account_name || "Not set"} · <b>No:</b>{" "}
                    {shortText(item.account_number, 4, 4)}
                  </span>
                  {item.rejection_reason ? <em>{item.rejection_reason}</em> : null}
                </div>
                <span className={`${styles.statusBadge} ${statusClass(item.status)}`}>
                  {item.status}
                </span>
              </div>
            )}
          />

          <section className={styles.security}>
            <FiShield />
            <div>
              <h3>Keep your wallet safe</h3>
              <p>Never share your password or verification codes.</p>
            </div>
          </section>

        </section>

        {error ? (
          <div className={styles.errorBox}>
            <span>{error}</span>
            <button type="button" onClick={loadProfile}>
              Retry
            </button>
          </div>
        ) : null}
      </main>

      <Footer />
    </div>
  );
}

function TransactionHistory({ active, title, loading, rows, pagination, onPrev, onNext, renderRow }) {
  const [expanded, setExpanded] = useState(true);
  const page = pagination?.page || 1;
  const totalPages = pagination?.total_pages || 1;

  return (
    <section className={styles.historyPanel} data-active={active}>
      <button type="button" className={styles.historyHead} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <span>
          <span className={styles.kicker}>History</span>
          <strong>{title}</strong>
        </span>
        <span>
          {totalPages > 1 && `Page ${page} / ${totalPages}`}
          <FiChevronDown aria-hidden="true" />
        </span>
      </button>

      <div className={styles.disclosure} inert={!expanded}>
        <div className={styles.historyBody}>

          <div className={styles.historyRows}>
            {loading ? (
              <SkeletonRows label="Loading transactions" />
            ) : rows.length ? (
              rows.map(renderRow)
            ) : (
              <div className={styles.emptyState}>No transactions yet.</div>
            )}
          </div>

          {totalPages > 1 && <div className={styles.pagination}>
            <button type="button" onClick={onPrev} disabled={!pagination?.has_prev || loading}>
              Previous
            </button>
            <button type="button" onClick={onNext} disabled={!pagination?.has_next || loading}>
              Next
            </button>
          </div>}
        </div>
      </div>
    </section>
  );
}


function CopyIcon({ done }) {
  const Icon = done ? FiCheck : FiCopy;
  return <Icon className={styles.copyIcon} aria-hidden="true" />;
}
