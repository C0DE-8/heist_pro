import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NavLink, useLocation } from "react-router-dom";
import {
  FaArchive,
  FaCalendarAlt,
  FaChevronDown,
  FaChevronLeft,
  FaChevronRight,
  FaClock,
  FaDatabase,
  FaEdit,
  FaGripVertical,
  FaPlus,
  FaQuestionCircle,
  FaRedoAlt,
  FaSave,
  FaSearch,
  FaTags,
  FaTrash,
  FaTrophy,
  FaUsers,
} from "react-icons/fa";
import AdminNavbar from "../../../components/admin/Navbar";
import AdminDialog from "../../../components/admin/AdminDialog";
import AdminPageHeader from "../../../components/admin/AdminPageHeader";
import Modal from "../../../components/ui/Modal";
import { ToastProvider, useToast } from "../../../components/ui/Toaster";
import {
  addAdminQuestionBankQuestions,
  assignAdminHeistQuestions,
  autoAddAdminHeistDemoUsers,
  createAdminAffiliateTask,
  createAdminDemoUser,
  createAdminHeistContent,
  createAdminHeist,
  createAdminPromoCode,
  deleteAdminAffiliateTask,
  deleteAdminHeistDemoUser,
  deleteAdminHeistContent,
  deleteAdminHeistQuestion,
  deleteAdminPromoCode,
  deleteAdminQuestionBankQuestion,
  expireAdminPromoCode,
  finalizeAdminHeist,
  getAdminAutoHeistSettings,
  getAdminAffiliateTaskProgress,
  getAdminDemoUsers,
  getAdminHeist,
  getAdminHeistContentBank,
  getAdminAffiliateTasks,
  getAdminHeistQuestions,
  getAdminHeists,
  getAdminPromoCodes,
  getAdminQuestionBank,
  runAdminAutoHeist,
  updateAdminAutoHeistSettings,
  updateAdminHeist,
  updateAdminAffiliateTask,
  updateAdminDemoUser,
  updateAdminHeistStatus,
  updateAdminPromoCode,
} from "../../../lib/adminHeists";
import styles from "./AdminHeists.module.css";
import { createAdminProduct, getAdminProducts } from "../../../lib/commerce";
import { useAdminDialog } from "../../../hooks/useAdminDialog";

const EMPTY_HEIST = {
  name: "",
  description: "",
  min_users: "3",
  max_users: "",
  ticket_price: "0",
  prize_cop_points: "0",
  reward_type: "cash",
  product_id: "",
  questions_per_session: "0",
  countdown_duration_minutes: "10",
  starts_at: "",
  ends_at: "",
};

const EMPTY_QUESTION = {
  question_text: "",
  correct_answer: "true",
  sort_order: "1",
};

let questionRowSequence = 0;

function createQuestionRow(overrides = {}) {
  return { ...EMPTY_QUESTION, ...overrides, clientKey: ++questionRowSequence };
}

const EMPTY_CONTENT = {
  name: "",
  description: "",
  is_active: true,
};

const EMPTY_TASK = {
  required_joins: "1",
  reward_cop_points: "0",
  is_active: true,
};

const EMPTY_AUTO_HEIST = {
  is_enabled: false,
  min_users: "3",
  max_users: "",
  ticket_price: "0",
  prize_cop_points: "0",
  questions_per_session: "3",
  countdown_duration_minutes: "10",
};

const EMPTY_PROMO_CODE = {
  code: "",
  copup_jr_amount: "1",
  max_redemptions: "",
  expires_at: "",
  is_active: true,
};

const EMPTY_AUTO_DEMO = {
  count: "1",
  answer_rate: "70",
  time_seconds: "60",
};

const HEISTS_PER_PAGE = 6;
const HEIST_FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "started", label: "Started" },
  { value: "hold", label: "Hold" },
  { value: "cancelled", label: "Cancelled" },
];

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

function formatDurationMinutes(value) {
  const minutes = Number(value);
  if (!Number.isFinite(minutes) || minutes <= 0) return "Not set";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem ? `${hours}h ${rem}m` : `${hours}h`;
}

function formatTimerWindow(heist) {
  if (!heist) return "Not scheduled";
  if (heist.countdown_ends_at) return `Ends ${formatDate(heist.countdown_ends_at)}`;
  if (heist.ends_at) return `Closes ${formatDate(heist.ends_at)}`;
  if (heist.starts_at) return `Starts ${formatDate(heist.starts_at)}`;
  return "No timer set";
}

function toDateTimeLocalValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (part) => String(part).padStart(2, "0");
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-") + `T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function heistToForm(heist) {
  return {
    name: heist?.name || "",
    description: heist?.description || "",
    min_users: String(heist?.min_users ?? "1"),
    max_users: heist?.max_users ? String(heist.max_users) : "",
    ticket_price: String(heist?.ticket_price ?? "0"),
    prize_cop_points: String(heist?.prize_cop_points ?? "0"),
    reward_type: heist?.reward_type || "cash",
    product_id: heist?.product_id ? String(heist.product_id) : "",
    questions_per_session: String(heist?.questions_per_session ?? "0"),
    countdown_duration_minutes: String(heist?.countdown_duration_minutes ?? "10"),
    starts_at: toDateTimeLocalValue(heist?.starts_at),
    ends_at: toDateTimeLocalValue(heist?.ends_at),
  };
}

function autoHeistToForm(settings) {
  return {
    is_enabled: Boolean(Number(settings?.is_enabled || 0)),
    min_users: String(settings?.min_users ?? "1"),
    max_users: settings?.max_users ? String(settings.max_users) : "",
    ticket_price: String(settings?.ticket_price ?? "0"),
    prize_cop_points: String(settings?.prize_cop_points ?? "0"),
    questions_per_session: String(settings?.questions_per_session ?? "0"),
    countdown_duration_minutes: String(settings?.countdown_duration_minutes ?? "10"),
  };
}

function pageCountFor(total) {
  return Math.max(1, Math.ceil(Number(total || 0) / HEISTS_PER_PAGE));
}

function paginateRows(rows, page) {
  const start = (page - 1) * HEISTS_PER_PAGE;
  return rows.slice(start, start + HEISTS_PER_PAGE);
}

function normalizeMaxUsers(value) {
  const maxUsers = Number(value || 0);
  return Number.isFinite(maxUsers) && maxUsers > 0 ? maxUsers : null;
}

function formatCapacity(heist) {
  const total = formatNum(heist?.total_participants);
  const maxUsers = Number(heist?.max_users || 0);
  return maxUsers > 0 ? `${total}/${formatNum(maxUsers)} players` : `${total} players`;
}

function parseBulkQuestions(value) {
  const text = String(value || "").trim();
  if (!text) return [];

  const rows = [];
  const pattern = /([^,\n;]+(?:,[^,\n;]+)*?)\s*,\s*(true|false)\s*(?:[.;\n]|$)/gi;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    const questionText = match[1]
      .replace(/^\s*[-*0-9.)]+\s*/, "")
      .replace(/\s+/g, " ")
      .trim();

    if (questionText) {
      rows.push({
        question_text: questionText,
        correct_answer: match[2].toLowerCase(),
      });
    }
  }

  return rows;
}

function getDatePart(value) {
  return String(value || "").split("T")[0] || "";
}

function getTimePart(value) {
  return String(value || "").split("T")[1] || "";
}

function mergeDateTimePart(currentValue, part, nextValue) {
  const date = part === "date" ? nextValue : getDatePart(currentValue);
  const time = part === "time" ? nextValue : getTimePart(currentValue);
  if (!date && !time) return "";
  if (!date) return "";
  return `${date}T${time || "00:00"}`;
}

function SchedulePicker({ label, value, onDateChange, onTimeChange }) {
  return (
    <section className={styles.scheduleCard}>
      <div className={styles.scheduleTitle}>
        <span className={styles.scheduleIcon}>
          <FaCalendarAlt />
        </span>
        <span>{label}</span>
      </div>
      <div className={styles.scheduleFields}>
        <label>
          <span>Date</span>
          <span className={styles.scheduleInputWrap}>
            <FaCalendarAlt />
            <input type="date" value={getDatePart(value)} onChange={(event) => onDateChange(event.target.value)} />
          </span>
        </label>
        <label>
          <span>Time</span>
          <span className={styles.scheduleInputWrap}>
            <FaClock />
            <input type="time" value={getTimePart(value)} onChange={(event) => onTimeChange(event.target.value)} />
          </span>
        </label>
      </div>
    </section>
  );
}

function AdminHeistsPage() {
  const toast = useToast();
  const adminDialog = useAdminDialog();
  const location = useLocation();
  const actionDragRef = useRef(null);
  const actionIdleTimerRef = useRef(null);
  const draggedQuestionIndexRef = useRef(null);

  const [heists, setHeists] = useState([]);
  const [detailHeist, setDetailHeist] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [questionBank, setQuestionBank] = useState([]);
  const [selectedBankQuestionIds, setSelectedBankQuestionIds] = useState([]);
  const [questionBankSummary, setQuestionBankSummary] = useState(null);
  const [contentBank, setContentBank] = useState([]);
  const [contentBankSummary, setContentBankSummary] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [progress, setProgress] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [demoUsers, setDemoUsers] = useState([]);
  const [demoUserBank, setDemoUserBank] = useState([]);
  const [promoCodes, setPromoCodes] = useState([]);
  const [products, setProducts] = useState([]);
  const [inlineProductOpen, setInlineProductOpen] = useState(false);
  const [inlineProduct, setInlineProduct] = useState({ name: "", description: "", sku: "", images: [] });
  const [promoSummary, setPromoSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [questionsModalOpen, setQuestionsModalOpen] = useState(false);
  const [contentModalOpen, setContentModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [finalizeModalOpen, setFinalizeModalOpen] = useState(false);

  const [createForm, setCreateForm] = useState(EMPTY_HEIST);
  const [editForm, setEditForm] = useState(EMPTY_HEIST);
  const [questionRows, setQuestionRows] = useState(() => [
    createQuestionRow({ sort_order: "1" }),
    createQuestionRow({ sort_order: "2" }),
    createQuestionRow({ sort_order: "3" }),
  ]);
  const [taskForm, setTaskForm] = useState(EMPTY_TASK);
  const [contentForm, setContentForm] = useState(EMPTY_CONTENT);
  const [autoHeistForm, setAutoHeistForm] = useState(EMPTY_AUTO_HEIST);
  const [promoForm, setPromoForm] = useState(EMPTY_PROMO_CODE);
  const [autoDemoForm, setAutoDemoForm] = useState(EMPTY_AUTO_DEMO);
  const [demoBankName, setDemoBankName] = useState("");
  const [bulkQuestionText, setBulkQuestionText] = useState("");
  const [statusValue, setStatusValue] = useState("pending");
  const [sessionQuestionCount, setSessionQuestionCount] = useState("0");
  const [activePage, setActivePage] = useState(1);
  const [completedPage, setCompletedPage] = useState(1);
  const [activeWorkflow, setActiveWorkflow] = useState("details");
  const [collapsedSections, setCollapsedSections] = useState({
    automation: true,
    selected: true,
    marketing: true,
  });
  const [heistSearch, setHeistSearch] = useState("");
  const [heistStatusFilter, setHeistStatusFilter] = useState("all");
  const [mobileActionPosition, setMobileActionPosition] = useState(null);
  const [mobileActionAwake, setMobileActionAwake] = useState(true);
  const pageMode = location.pathname.endsWith("/content-bank")
    ? "content"
    : location.pathname.endsWith("/question-bank")
      ? "questions"
      : location.pathname.endsWith("/promo-codes")
        ? "promo"
        : location.pathname.endsWith("/archive")
          ? "archive"
          : "main";
  const isMainPage = pageMode === "main";
  const isContentPage = pageMode === "content";
  const isQuestionBankPage = pageMode === "questions";
  const isPromoPage = pageMode === "promo";
  const isArchivePage = pageMode === "archive";

  const selectedHeist = useMemo(
    () => heists.find((heist) => Number(heist.id) === Number(selectedId)) || null,
    [heists, selectedId]
  );

  const activeDetailHeist = useMemo(() => {
    if (Number(detailHeist?.id) === Number(selectedId)) return detailHeist;
    return selectedHeist;
  }, [detailHeist, selectedHeist, selectedId]);

  const demoQuestionLimit = useMemo(
    () => Math.max(Number(activeDetailHeist?.total_questions || 0), questions.length),
    [activeDetailHeist?.total_questions, questions.length]
  );


  const totals = useMemo(
    () => ({
      all: heists.length,
      pending: heists.filter((h) => h.status === "pending").length,
      started: heists.filter((h) => h.status === "started").length,
      completed: heists.filter((h) => h.status === "completed").length,
    }),
    [heists]
  );

  const activeHeists = useMemo(
    () => heists.filter((heist) => heist.status !== "completed"),
    [heists]
  );

  const completedHeists = useMemo(
    () => heists.filter((heist) => heist.status === "completed"),
    [heists]
  );

  const normalizedHeistSearch = heistSearch.trim().toLowerCase();

  const filterHeistRows = useCallback(
    (rows) =>
      rows.filter((heist) => {
        const matchesStatus =
          heistStatusFilter === "all" || String(heist.status) === heistStatusFilter;
        const haystack = [
          heist.name,
          heist.description,
          heist.status,
          heist.winner_username,
          heist.winner_full_name,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        const matchesSearch = !normalizedHeistSearch || haystack.includes(normalizedHeistSearch);
        return matchesStatus && matchesSearch;
      }),
    [heistStatusFilter, normalizedHeistSearch]
  );

  const filteredActiveHeists = useMemo(
    () => filterHeistRows(activeHeists),
    [activeHeists, filterHeistRows]
  );

  const filteredCompletedHeists = useMemo(
    () =>
      completedHeists.filter((heist) => {
        if (!normalizedHeistSearch) return true;
        return [heist.name, heist.description, heist.winner_username, heist.winner_full_name]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(normalizedHeistSearch);
      }),
    [completedHeists, normalizedHeistSearch]
  );

  const activePageCount = useMemo(
    () => pageCountFor(filteredActiveHeists.length),
    [filteredActiveHeists.length]
  );
  const completedPageCount = useMemo(
    () => pageCountFor(filteredCompletedHeists.length),
    [filteredCompletedHeists.length]
  );

  const pagedActiveHeists = useMemo(
    () => paginateRows(filteredActiveHeists, activePage),
    [filteredActiveHeists, activePage]
  );

  const pagedCompletedHeists = useMemo(
    () => paginateRows(filteredCompletedHeists, completedPage),
    [filteredCompletedHeists, completedPage]
  );

  const loadHeists = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAdminHeists();
      const rows = Array.isArray(data?.heists) ? data.heists : [];
      setHeists(rows);
      setSelectedId((current) => {
        if (current) return current;
        return rows.find((heist) => heist.status !== "completed")?.id || rows[0]?.id || null;
      });
    } catch (err) {
      console.error("Load admin heists error:", err);
      setError(err?.response?.data?.message || "Unable to load heists.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadQuestionBank = useCallback(async () => {
    try {
      const data = await getAdminQuestionBank();
      setQuestionBank(Array.isArray(data?.questions) ? data.questions : []);
      setQuestionBankSummary(data?.summary || null);
    } catch (err) {
      console.error("Load question bank error:", err);
      toast.error(err?.response?.data?.message || "Unable to load question bank.");
    }
  }, [toast]);

  const loadContentBank = useCallback(async () => {
    try {
      const data = await getAdminHeistContentBank();
      setContentBank(Array.isArray(data?.items) ? data.items : []);
      setContentBankSummary(data?.summary || null);
    } catch (err) {
      console.error("Load heist content bank error:", err);
      toast.error(err?.response?.data?.message || "Unable to load heist content bank.");
    }
  }, [toast]);

  const loadAutoHeistSettings = useCallback(async () => {
    try {
      const data = await getAdminAutoHeistSettings();
      setAutoHeistForm(autoHeistToForm(data?.settings));
    } catch (err) {
      console.error("Load auto heist settings error:", err);
      toast.error(err?.response?.data?.message || "Unable to load auto heist settings.");
    }
  }, [toast]);

  const loadPromoCodes = useCallback(async () => {
    try {
      const data = await getAdminPromoCodes();
      setPromoCodes(Array.isArray(data?.codes) ? data.codes : []);
      setPromoSummary(data?.summary || null);
    } catch (err) {
      console.error("Load promo codes error:", err);
      toast.error(err?.response?.data?.message || "Unable to load promo codes.");
    }
  }, [toast]);

  const loadDemoUserBank = useCallback(async () => {
    try {
      const data = await getAdminDemoUsers();
      setDemoUserBank(Array.isArray(data?.demo_users) ? data.demo_users : []);
    } catch (err) {
      console.error("Load demo user bank error:", err);
      toast.error(err?.response?.data?.message || "Unable to load demo users.");
    }
  }, [toast]);

  const loadProducts = useCallback(async () => {
    try { const data = await getAdminProducts(); setProducts((data?.products || []).filter((product) => Number(product.is_active))); }
    catch (err) { console.error("Load Product Bank error:", err); }
  }, []);

  const saveInlineProduct = async () => {
    if (!inlineProduct.name.trim() || !inlineProduct.images.length) { toast.warn("Product name and at least one image are required"); return; }
    setBusy(true);
    try {
      const body = new FormData(); body.append("name", inlineProduct.name); body.append("description", inlineProduct.description); body.append("sku", inlineProduct.sku); body.append("primary_index", "0"); inlineProduct.images.forEach((file) => body.append("images", file));
      const data = await createAdminProduct(body); await loadProducts();
      setCreateForm((prev) => ({ ...prev, product_id: String(data.product.id), reward_type: "product" }));
      setInlineProduct({ name: "", description: "", sku: "", images: [] }); setInlineProductOpen(false); toast.success("Product saved and selected");
    } catch (err) { toast.error(err?.response?.data?.message || "Unable to save product"); }
    finally { setBusy(false); }
  };

  const loadSelectedDetails = useCallback(async () => {
    if (!selectedId) {
      setDetailHeist(null);
      setQuestions([]);
      setTasks([]);
      setProgress([]);
      setParticipants([]);
      setDemoUsers([]);
      return;
    }

    setDetailLoading(true);
    try {
      const [heistData, questionData, taskData, progressData] = await Promise.all([
        getAdminHeist(selectedId),
        getAdminHeistQuestions(selectedId),
        getAdminAffiliateTasks(selectedId),
        getAdminAffiliateTaskProgress(selectedId),
      ]);

      setDetailHeist(heistData?.heist || null);
      setQuestions(Array.isArray(questionData?.questions) ? questionData.questions : []);
      setTasks(Array.isArray(taskData?.tasks) ? taskData.tasks : []);
      setProgress(Array.isArray(progressData?.progress) ? progressData.progress : []);
      setParticipants(Array.isArray(heistData?.participants) ? heistData.participants : []);
      setDemoUsers(Array.isArray(heistData?.demo_submissions) ? heistData.demo_submissions : []);
    } catch (err) {
      console.error("Load heist details error:", err);
      toast.error(err?.response?.data?.message || "Unable to load heist details.");
    } finally {
      setDetailLoading(false);
    }
  }, [selectedId, toast]);

  useEffect(() => {
    loadHeists();
    loadQuestionBank();
    loadContentBank();
    loadAutoHeistSettings();
    loadDemoUserBank();
    loadPromoCodes();
    loadProducts();
  }, [loadHeists, loadQuestionBank, loadContentBank, loadAutoHeistSettings, loadDemoUserBank, loadPromoCodes, loadProducts]);

  useEffect(() => {
    if (activeDetailHeist?.status) setStatusValue(activeDetailHeist.status);
  }, [activeDetailHeist?.status]);

  useEffect(() => {
    if (activeDetailHeist) {
      setSessionQuestionCount(String(activeDetailHeist.questions_per_session || 0));
    }
  }, [activeDetailHeist]);

  useEffect(() => {
    setActiveWorkflow("details");
  }, [selectedId]);

  useEffect(() => {
    loadSelectedDetails();
  }, [loadSelectedDetails]);

  useEffect(() => {
    setActivePage((current) => Math.min(current, activePageCount));
  }, [activePageCount]);

  useEffect(() => {
    setCompletedPage((current) => Math.min(current, completedPageCount));
  }, [completedPageCount]);

  useEffect(() => {
    setActivePage(1);
    setCompletedPage(1);
  }, [heistSearch, heistStatusFilter]);

  useEffect(() => {
    if (!isArchivePage || !completedHeists.length) return;
    const selectedIsCompleted = completedHeists.some(
      (heist) => Number(heist.id) === Number(selectedId)
    );
    if (!selectedIsCompleted) setSelectedId(completedHeists[0].id);
  }, [completedHeists, isArchivePage, selectedId]);

  const wakeMobileActions = useCallback(() => {
    setMobileActionAwake(true);
    if (actionIdleTimerRef.current) window.clearTimeout(actionIdleTimerRef.current);
    actionIdleTimerRef.current = window.setTimeout(() => {
      setMobileActionAwake(false);
    }, 2600);
  }, []);

  useEffect(() => {
    wakeMobileActions();
    return () => {
      if (actionIdleTimerRef.current) window.clearTimeout(actionIdleTimerRef.current);
    };
  }, [wakeMobileActions]);

  const startMobileActionDrag = useCallback(
    (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      const bar = event.currentTarget.parentElement;
      if (!bar) return;

      const rect = bar.getBoundingClientRect();
      actionDragRef.current = {
        offsetX: event.clientX - rect.left,
        offsetY: event.clientY - rect.top,
        width: rect.width,
        height: rect.height,
      };
      setMobileActionPosition({ x: rect.left, y: rect.top });
      wakeMobileActions();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    },
    [wakeMobileActions]
  );

  const moveMobileActionBar = useCallback(
    (event) => {
      const drag = actionDragRef.current;
      if (!drag) return;

      const padding = 10;
      const maxX = Math.max(padding, window.innerWidth - drag.width - padding);
      const maxY = Math.max(padding, window.innerHeight - drag.height - padding);
      const nextX = Math.min(Math.max(event.clientX - drag.offsetX, padding), maxX);
      const nextY = Math.min(Math.max(event.clientY - drag.offsetY, padding), maxY);
      setMobileActionPosition({ x: nextX, y: nextY });
      wakeMobileActions();
    },
    [wakeMobileActions]
  );

  const stopMobileActionDrag = useCallback(
    (event) => {
      if (!actionDragRef.current) return;
      actionDragRef.current = null;
      event.currentTarget.releasePointerCapture?.(event.pointerId);
      wakeMobileActions();
    },
    [wakeMobileActions]
  );

  const updateCreateForm = (event) => {
    const { name, value } = event.target;
    setCreateForm((prev) => ({ ...prev, [name]: value }));
  };

  const updateEditForm = (event) => {
    const { name, value } = event.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const updateScheduleField = (mode, field, part, value) => {
    const updater = mode === "edit" ? setEditForm : setCreateForm;
    updater((prev) => ({
      ...prev,
      [field]: mergeDateTimePart(prev[field], part, value),
    }));
  };

  const updateContentForm = (event) => {
    const { name, type, checked, value } = event.target;
    setContentForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const updateAutoHeistForm = (event) => {
    const { name, type, checked, value } = event.target;
    setAutoHeistForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const updatePromoForm = (event) => {
    const { name, type, checked, value } = event.target;
    setPromoForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : name === "code" ? value.toUpperCase() : value,
    }));
  };

  const applyContentTemplate = (mode, contentId) => {
    const item = contentBank.find((entry) => Number(entry.id) === Number(contentId));
    if (!item) return;
    const updater = mode === "edit" ? setEditForm : setCreateForm;
    updater((prev) => ({
      ...prev,
      name: item.name || "",
      description: item.description || "",
    }));
  };

  const openEditModal = () => {
    if (!activeDetailHeist) return;
    setEditForm(heistToForm(activeDetailHeist));
    setEditModalOpen(true);
  };

  const createHeist = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!createForm.name.trim()) {
      toast.warn("Heist name is required");
      return;
    }

    setBusy(true);
    try {
      const payload = {
        ...createForm,
        min_users: Number(createForm.min_users || 1),
        max_users: normalizeMaxUsers(createForm.max_users),
        ticket_price: Number(createForm.ticket_price || 0),
        prize_cop_points: Number(createForm.prize_cop_points || 0),
        questions_per_session: Number(createForm.questions_per_session || 0),
        question_count: Number(createForm.questions_per_session || 0),
        countdown_duration_minutes: Number(createForm.countdown_duration_minutes || 10),
        starts_at: createForm.starts_at || null,
        ends_at: createForm.ends_at || null,
      };

      const data = await createAdminHeist(payload);
      toast.success("Heist created");
      setCreateForm(EMPTY_HEIST);
      setCreateModalOpen(false);
      await Promise.all([loadHeists(), loadQuestionBank()]);
      if (data?.heist_id) setSelectedId(data.heist_id);
    } catch (err) {
      console.error("Create heist error:", err);
      toast.error(err?.response?.data?.message || "Unable to create heist.");
    } finally {
      setBusy(false);
    }
  };

  const updateHeist = async (event) => {
    event.preventDefault();
    if (!selectedId || busy) return;
    if (!editForm.name.trim()) {
      toast.warn("Heist name is required");
      return;
    }

    setBusy(true);
    try {
      await updateAdminHeist(selectedId, {
        ...editForm,
        min_users: Number(editForm.min_users || 1),
        max_users: normalizeMaxUsers(editForm.max_users),
        ticket_price: Number(editForm.ticket_price || 0),
        prize_cop_points: Number(editForm.prize_cop_points || 0),
        questions_per_session: Number(editForm.questions_per_session || 0),
        countdown_duration_minutes: Number(editForm.countdown_duration_minutes || 10),
        starts_at: editForm.starts_at || null,
        ends_at: editForm.ends_at || null,
      });
      toast.success("Heist updated");
      setEditModalOpen(false);
      await Promise.all([loadHeists(), loadSelectedDetails()]);
    } catch (err) {
      console.error("Update heist error:", err);
      toast.error(err?.response?.data?.message || "Unable to update heist.");
    } finally {
      setBusy(false);
    }
  };

  const updateQuestion = (index, key, value) => {
    setQuestionRows((prev) =>
      prev.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: value } : row))
    );
  };

  const reorderQuestionRows = (targetIndex) => {
    const sourceIndex = draggedQuestionIndexRef.current;
    draggedQuestionIndexRef.current = null;
    if (sourceIndex === null || sourceIndex === targetIndex) return;

    setQuestionRows((prev) => {
      const next = [...prev];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next.map((row, index) => ({ ...row, sort_order: String(index + 1) }));
    });
  };

  const addQuestionRow = () => {
    setQuestionRows((prev) => [
      ...prev,
      createQuestionRow({ sort_order: String(prev.length + 1) }),
    ]);
  };

  const removeQuestionRow = (index) => {
    setQuestionRows((prev) => prev.filter((_, rowIndex) => rowIndex !== index));
  };

  const toggleCollapsedSection = (section) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const applyBulkQuestionsToRows = () => {
    const parsedRows = parseBulkQuestions(bulkQuestionText);
    if (!parsedRows.length) {
      toast.warn("Use this format: can a dog bark, true. sky is green, false.");
      return;
    }

    setQuestionRows(
      parsedRows.map((row, index) => ({
        ...createQuestionRow(row),
        sort_order: String(index + 1),
      }))
    );
    setBulkQuestionText("");
    toast.success(`${formatNum(parsedRows.length)} question(s) formatted`);
  };

  const addQuestions = async (event) => {
    event.preventDefault();
    if (busy) return;

    const manualRows = questionRows
      .map((row, index) => ({
        question_text: row.question_text.trim(),
        correct_answer: row.correct_answer,
        sort_order: Number(row.sort_order || index + 1),
      }))
      .filter((row) => row.question_text);
    const bulkRows = parseBulkQuestions(bulkQuestionText).map((row, index) => ({
      ...row,
      sort_order: manualRows.length + index + 1,
    }));
    const payload = [...manualRows, ...bulkRows];

    if (!payload.length) {
      toast.warn("Add rows or paste questions using: question, true");
      return;
    }

    setBusy(true);
    try {
      await addAdminQuestionBankQuestions(payload);
      toast.success("Questions added to bank");
      setQuestionRows([createQuestionRow({ sort_order: String(questions.length + 1) })]);
      setBulkQuestionText("");
      setQuestionsModalOpen(false);
      await loadQuestionBank();
    } catch (err) {
      console.error("Add questions error:", err);
      toast.error(err?.response?.data?.message || "Unable to add questions.");
    } finally {
      setBusy(false);
    }
  };

  const updateStatus = async () => {
    if (!selectedId || busy || !statusValue) return;

    setBusy(true);
    try {
      await updateAdminHeistStatus(selectedId, statusValue);
      toast.success("Status updated");
      await loadHeists();
    } catch (err) {
      console.error("Update heist status error:", err);
      toast.error(err?.response?.data?.message || "Unable to update status.");
    } finally {
      setBusy(false);
    }
  };

  const saveSessionQuestionCount = async () => {
    if (!selectedId || busy) return;
    const count = Number(sessionQuestionCount);
    if (!Number.isInteger(count) || count < 0) {
      toast.warn("Questions per session must be 0 or greater");
      return;
    }

    setBusy(true);
    try {
      await assignAdminHeistQuestions(selectedId, count);
      toast.success("Question bank assigned");
      await Promise.all([loadHeists(), loadSelectedDetails(), loadQuestionBank()]);
    } catch (err) {
      console.error("Update question session count error:", err);
      toast.error(err?.response?.data?.message || "Unable to update question session count.");
    } finally {
      setBusy(false);
    }
  };

  const requestFinalizeHeist = () => {
    if (!selectedId || busy) return;
    setFinalizeModalOpen(true);
  };

  const finalizeHeist = async () => {
    if (!selectedId || busy) return;

    setBusy(true);
    try {
      const data = await finalizeAdminHeist(selectedId);
      toast.success(
        data?.winner
          ? `Winner awarded ${formatNum(data.awarded_points)} CP`
          : "Heist finalized without submitted winner"
      );
      await Promise.all([loadHeists(), loadSelectedDetails()]);
      setFinalizeModalOpen(false);
    } catch (err) {
      console.error("Finalize heist error:", err);
      toast.error(err?.response?.data?.message || "Unable to finalize heist.");
    } finally {
      setBusy(false);
    }
  };

  const deleteQuestion = async (question) => {
    if (!selectedId || !question?.id || busy) return;
    const ok = await adminDialog.confirm({
      title: "Delete question?",
      message: "This question will be removed from the heist.",
      confirmLabel: "Delete question",
      tone: "danger",
    });
    if (!ok) return;

    setBusy(true);
    try {
      await deleteAdminHeistQuestion(selectedId, question.id);
      toast.success("Question deleted");
      await Promise.all([loadSelectedDetails(), loadHeists()]);
    } catch (err) {
      console.error("Delete question error:", err);
      toast.error(err?.response?.data?.message || "Unable to delete question.");
    } finally {
      setBusy(false);
    }
  };

  const autoAddDemoUsers = async (event) => {
    event.preventDefault();
    if (!selectedId || busy) return;
    if (demoQuestionLimit <= 0) {
      toast.warn("Assign questions to this heist before adding demo players.");
      return;
    }

    setBusy(true);
    try {
      const data = await autoAddAdminHeistDemoUsers(selectedId, {
        count: Number(autoDemoForm.count),
        answer_rate: Number(autoDemoForm.answer_rate),
        time_seconds: Number(autoDemoForm.time_seconds),
      });
      toast.success(
        `${formatNum(data?.added_count || autoDemoForm.count)} demo users added · ${formatNum(
          data?.occupied_seats
        )}${data?.max_users ? `/${formatNum(data.max_users)}` : ""} seats filled`
      );
      await Promise.all([loadSelectedDetails(), loadHeists()]);
    } catch (err) {
      console.error("Auto add demo players error:", err);
      toast.error(err?.response?.data?.message || "Unable to automatically add demo users.");
    } finally {
      setBusy(false);
    }
  };

  const createDemoBankUser = async () => {
    const displayName = demoBankName.trim();
    if (!displayName || busy) return;

    setBusy(true);
    try {
      await createAdminDemoUser({ display_name: displayName });
      toast.success("Demo user saved");
      setDemoBankName("");
      await loadDemoUserBank();
    } catch (err) {
      console.error("Create demo bank user error:", err);
      toast.error(err?.response?.data?.message || "Unable to save demo user.");
    } finally {
      setBusy(false);
    }
  };

  const toggleDemoBankUser = async (demoUser) => {
    if (!demoUser?.id || busy) return;

    setBusy(true);
    try {
      await updateAdminDemoUser(demoUser.id, { is_active: !Number(demoUser.is_active) });
      toast.success("Demo user updated");
      await loadDemoUserBank();
    } catch (err) {
      console.error("Update demo bank user error:", err);
      toast.error(err?.response?.data?.message || "Unable to update demo user.");
    } finally {
      setBusy(false);
    }
  };

  const renameDemoBankUser = async (demoUser) => {
    if (!demoUser?.id || busy) return;
    const nextName = await adminDialog.prompt({
      title: "Rename demo user",
      label: "Display name",
      initialValue: demoUser.display_name,
      confirmLabel: "Save name",
    });
    if (nextName === null) return;
    const displayName = nextName.trim();
    if (!displayName || displayName === demoUser.display_name) return;

    setBusy(true);
    try {
      await updateAdminDemoUser(demoUser.id, { display_name: displayName });
      toast.success("Demo user renamed");
      await loadDemoUserBank();
      await loadSelectedDetails();
    } catch (err) {
      console.error("Rename demo bank user error:", err);
      toast.error(err?.response?.data?.message || "Unable to rename demo user.");
    } finally {
      setBusy(false);
    }
  };

  const deleteDemoUser = async (demoUser) => {
    if (!selectedId || !demoUser?.id || busy) return;
    const ok = await adminDialog.confirm({
      title: "Remove demo player?",
      message: `${demoUser.display_name} will be removed from this heist leaderboard and its occupied seat will be released.`,
      confirmLabel: "Remove player",
      tone: "danger",
    });
    if (!ok) return;

    setBusy(true);
    try {
      await deleteAdminHeistDemoUser(selectedId, demoUser.id);
      toast.success("Demo player deleted");
      await loadSelectedDetails();
    } catch (err) {
      console.error("Delete demo player error:", err);
      toast.error(err?.response?.data?.message || "Unable to delete demo player.");
    } finally {
      setBusy(false);
    }
  };

  const deleteBankQuestion = async (question) => {
    if (!question?.id || busy) return;
    const ok = await adminDialog.confirm({
      title: "Delete bank question?",
      message: "This unused question will be permanently removed from the question bank.",
      confirmLabel: "Delete question",
      tone: "danger",
    });
    if (!ok) return;

    setBusy(true);
    try {
      await deleteAdminQuestionBankQuestion(question.id);
      toast.success("Bank question deleted");
      await loadQuestionBank();
    } catch (err) {
      console.error("Delete bank question error:", err);
      toast.error(err?.response?.data?.message || "Unable to delete bank question.");
    } finally {
      setBusy(false);
    }
  };

  const toggleBankQuestion = (questionId) => {
    setSelectedBankQuestionIds((current) => current.includes(questionId)
      ? current.filter((id) => id !== questionId)
      : [...current, questionId]);
  };

  const toggleAllUnusedBankQuestions = () => {
    const unusedIds = questionBank.filter((question) => question.usage_status === "unused").map((question) => question.id);
    const allSelected = unusedIds.length > 0 && unusedIds.every((id) => selectedBankQuestionIds.includes(id));
    setSelectedBankQuestionIds(allSelected ? [] : unusedIds);
  };

  const deleteSelectedBankQuestions = async () => {
    const selectedIds = selectedBankQuestionIds.filter((id) =>
      questionBank.some((question) => question.id === id && question.usage_status === "unused")
    );
    if (!selectedIds.length || busy) return;

    const confirmed = await adminDialog.confirm({
      title: `Delete ${selectedIds.length} questions?`,
      message: "Selected unused questions will be permanently removed from the question bank.",
      confirmLabel: "Delete selected",
      tone: "danger",
    });
    if (!confirmed) return;

    setBusy(true);
    try {
      const results = await Promise.allSettled(selectedIds.map((id) => deleteAdminQuestionBankQuestion(id)));
      const deletedCount = results.filter((result) => result.status === "fulfilled").length;
      const failedCount = results.length - deletedCount;
      setSelectedBankQuestionIds([]);
      await loadQuestionBank();
      if (deletedCount) toast.success(`${formatNum(deletedCount)} question(s) deleted`);
      if (failedCount) toast.error(`${formatNum(failedCount)} question(s) could not be deleted`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Unable to delete selected questions.");
    } finally {
      setBusy(false);
    }
  };

  const createContent = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!contentForm.name.trim() || !contentForm.description.trim()) {
      toast.warn("Name and description are required");
      return;
    }

    setBusy(true);
    try {
      await createAdminHeistContent({
        name: contentForm.name.trim(),
        description: contentForm.description.trim(),
        is_active: contentForm.is_active,
      });
      toast.success("Heist content saved");
      setContentForm(EMPTY_CONTENT);
      setContentModalOpen(false);
      await loadContentBank();
    } catch (err) {
      console.error("Create heist content error:", err);
      toast.error(err?.response?.data?.message || "Unable to save heist content.");
    } finally {
      setBusy(false);
    }
  };

  const deleteContent = async (item) => {
    if (!item?.id || busy) return;
    const ok = await adminDialog.confirm({
      title: "Delete heist content?",
      message: `${item.name} and its saved description will be permanently removed from the bank.`,
      confirmLabel: "Delete content",
      tone: "danger",
    });
    if (!ok) return;

    setBusy(true);
    try {
      await deleteAdminHeistContent(item.id);
      toast.success("Heist content deleted");
      await loadContentBank();
    } catch (err) {
      console.error("Delete heist content error:", err);
      toast.error(err?.response?.data?.message || "Unable to delete heist content.");
    } finally {
      setBusy(false);
    }
  };

  const saveAutoHeistSettings = async (event) => {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    try {
      const data = await updateAdminAutoHeistSettings({
        is_enabled: autoHeistForm.is_enabled,
        min_users: Number(autoHeistForm.min_users || 1),
        max_users: normalizeMaxUsers(autoHeistForm.max_users),
        ticket_price: Number(autoHeistForm.ticket_price || 0),
        prize_cop_points: Number(autoHeistForm.prize_cop_points || 0),
        questions_per_session: Number(autoHeistForm.questions_per_session || 0),
        countdown_duration_minutes: Number(autoHeistForm.countdown_duration_minutes || 10),
      });
      setAutoHeistForm(autoHeistToForm(data?.settings));
      toast.success("Auto heist settings saved");
    } catch (err) {
      console.error("Save auto heist settings error:", err);
      toast.error(err?.response?.data?.message || "Unable to save auto heist settings.");
    } finally {
      setBusy(false);
    }
  };

  const runAutoHeistNow = async () => {
    if (busy) return;

    setBusy(true);
    try {
      const data = await runAdminAutoHeist();
      toast.success(data?.heist_id ? `Auto heist created #${data.heist_id}` : "Auto heist created");
      await Promise.all([loadHeists(), loadQuestionBank()]);
      if (data?.heist_id) setSelectedId(data.heist_id);
    } catch (err) {
      console.error("Run auto heist error:", err);
      const message = err?.response?.data?.reason
        ? `${err.response.data.message}: ${err.response.data.reason}`
        : err?.response?.data?.message || "Unable to create auto heist.";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  const unusedBankCount = Number(questionBankSummary?.unused || 0);
  const activeContentCount = Number(contentBankSummary?.active || 0);
  const activePromoCount = Number(promoSummary?.active || 0);
  const bulkQuestionPreview = useMemo(
    () => parseBulkQuestions(bulkQuestionText),
    [bulkQuestionText]
  );

  const heistNavItems = [
    {
      to: "/admin/heists",
      end: true,
      icon: <FaTrophy />,
      title: "Manage",
      note: `${formatNum(activeHeists.length)} active`,
    },
    {
      to: "/admin/heists/content-bank",
      icon: <FaDatabase />,
      title: "Name bank",
      note: `${formatNum(activeContentCount)} active`,
    },
    {
      to: "/admin/heists/question-bank",
      icon: <FaQuestionCircle />,
      title: "Questions",
      note: `${formatNum(unusedBankCount)} unused`,
    },
    {
      to: "/admin/heists/promo-codes",
      icon: <FaTags />,
      title: "Promo codes",
      note: `${formatNum(activePromoCount)} active`,
    },
    {
      to: "/admin/heists/archive",
      icon: <FaArchive />,
      title: "Archive",
      note: `${formatNum(completedHeists.length)} complete`,
    },
  ];

  const workflowItems = activeDetailHeist
    ? [
        {
          id: "details",
          icon: <FaTrophy />,
          title: "Details",
          note: activeDetailHeist.status,
        },
        {
          id: "players",
          icon: <FaUsers />,
          title: "Players",
          note: `${formatNum(activeDetailHeist.total_participants)} joined`,
        },
        {
          id: "questions",
          icon: <FaQuestionCircle />,
          title: "Questions",
          note: `${formatNum(activeDetailHeist.total_questions)} assigned`,
        },
        {
          id: "demo",
          icon: <FaUsers />,
          title: "Demo",
          note: `${formatNum(activeDetailHeist.total_demo_submissions)} players`,
        },
        {
          id: "affiliate",
          icon: <FaTags />,
          title: "Affiliate",
          note: `${formatNum(tasks.length)} tasks`,
        },
      ]
    : [];

  const createPromoCode = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!promoForm.code.trim()) {
      toast.warn("Promo code is required");
      return;
    }

    setBusy(true);
    try {
      await createAdminPromoCode({
        code: promoForm.code.trim(),
        copup_jr_amount: Number(promoForm.copup_jr_amount || 0),
        max_redemptions: promoForm.max_redemptions ? Number(promoForm.max_redemptions) : null,
        expires_at: promoForm.expires_at || null,
        is_active: promoForm.is_active,
      });
      toast.success("Promo code created");
      setPromoForm(EMPTY_PROMO_CODE);
      await loadPromoCodes();
    } catch (err) {
      console.error("Create promo code error:", err);
      toast.error(err?.response?.data?.message || "Unable to create promo code.");
    } finally {
      setBusy(false);
    }
  };

  const editPromoCode = async (promoCode) => {
    if (!promoCode?.id || busy) return;
    const code = await adminDialog.prompt({
      title: "Edit promo code",
      label: "Promo code",
      initialValue: promoCode.code,
      confirmLabel: "Continue",
    });
    if (code === null) return;
    const amount = await adminDialog.prompt({
      title: "Edit promo reward",
      label: "CopUp Jr amount",
      inputType: "number",
      min: "1",
      initialValue: String(promoCode.copup_jr_amount || 1),
      confirmLabel: "Continue",
    });
    if (amount === null) return;
    const maxRedemptions = await adminDialog.prompt({
      title: "Redemption limit",
      label: "Maximum redemptions",
      message: "Leave this blank for unlimited redemptions.",
      inputType: "number",
      min: "1",
      required: false,
      initialValue: promoCode.max_redemptions === null ? "" : String(promoCode.max_redemptions || ""),
      confirmLabel: "Continue",
    });
    if (maxRedemptions === null) return;
    const expiresAt = await adminDialog.prompt({
      title: "Promo expiry",
      label: "Expiry date and time",
      message: "Leave this blank if the promo code should not expire.",
      inputType: "datetime-local",
      required: false,
      initialValue: promoCode.expires_at ? String(promoCode.expires_at).slice(0, 16) : "",
      confirmLabel: "Save promo",
    });
    if (expiresAt === null) return;

    setBusy(true);
    try {
      await updateAdminPromoCode(promoCode.id, {
        code: code.trim(),
        copup_jr_amount: Number(amount || 0),
        max_redemptions: maxRedemptions.trim() ? Number(maxRedemptions) : null,
        expires_at: expiresAt.trim() || null,
      });
      toast.success("Promo code updated");
      await loadPromoCodes();
    } catch (err) {
      console.error("Update promo code error:", err);
      toast.error(err?.response?.data?.message || "Unable to update promo code.");
    } finally {
      setBusy(false);
    }
  };

  const togglePromoCode = async (promoCode) => {
    if (!promoCode?.id || busy) return;

    setBusy(true);
    try {
      await updateAdminPromoCode(promoCode.id, { is_active: !Number(promoCode.is_active) });
      toast.success("Promo code updated");
      await loadPromoCodes();
    } catch (err) {
      console.error("Toggle promo code error:", err);
      toast.error(err?.response?.data?.message || "Unable to update promo code.");
    } finally {
      setBusy(false);
    }
  };

  const expirePromoCode = async (promoCode) => {
    if (!promoCode?.id || busy) return;
    const ok = await adminDialog.confirm({
      title: "Expire promo code?",
      message: `${promoCode.code} will stop working immediately.`,
      confirmLabel: "Expire now",
      tone: "danger",
    });
    if (!ok) return;

    setBusy(true);
    try {
      await expireAdminPromoCode(promoCode.id);
      toast.success("Promo code expired");
      await loadPromoCodes();
    } catch (err) {
      console.error("Expire promo code error:", err);
      toast.error(err?.response?.data?.message || "Unable to expire promo code.");
    } finally {
      setBusy(false);
    }
  };

  const deletePromoCode = async (promoCode) => {
    if (!promoCode?.id || busy) return;
    const ok = await adminDialog.confirm({
      title: "Delete promo code?",
      message: `${promoCode.code} will be permanently removed.`,
      confirmLabel: "Delete promo",
      tone: "danger",
    });
    if (!ok) return;

    setBusy(true);
    try {
      await deleteAdminPromoCode(promoCode.id);
      toast.success("Promo code deleted");
      await loadPromoCodes();
    } catch (err) {
      console.error("Delete promo code error:", err);
      toast.error(err?.response?.data?.message || "Unable to delete promo code.");
    } finally {
      setBusy(false);
    }
  };

  const createTask = async (event) => {
    event.preventDefault();
    if (!selectedId || busy) return;

    setBusy(true);
    try {
      await createAdminAffiliateTask(selectedId, {
        required_joins: Number(taskForm.required_joins || 1),
        reward_cop_points: Number(taskForm.reward_cop_points || 0),
        is_active: taskForm.is_active,
      });
      toast.success("Affiliate task created");
      setTaskForm(EMPTY_TASK);
      setTaskModalOpen(false);
      await loadSelectedDetails();
    } catch (err) {
      console.error("Create affiliate task error:", err);
      toast.error(err?.response?.data?.message || "Unable to create affiliate task.");
    } finally {
      setBusy(false);
    }
  };

  const toggleTask = async (task) => {
    if (!selectedId || !task?.id || busy) return;

    setBusy(true);
    try {
      await updateAdminAffiliateTask(selectedId, task.id, {
        is_active: !Number(task.is_active),
      });
      toast.success("Affiliate task updated");
      await loadSelectedDetails();
    } catch (err) {
      console.error("Update affiliate task error:", err);
      toast.error(err?.response?.data?.message || "Unable to update affiliate task.");
    } finally {
      setBusy(false);
    }
  };

  const deleteTask = async (task) => {
    if (!selectedId || !task?.id || busy) return;
    const ok = await adminDialog.confirm({
      title: "Delete affiliate task?",
      message: "This task will be removed from the selected heist.",
      confirmLabel: "Delete task",
      tone: "danger",
    });
    if (!ok) return;

    setBusy(true);
    try {
      await deleteAdminAffiliateTask(selectedId, task.id);
      toast.success("Affiliate task deleted");
      await loadSelectedDetails();
    } catch (err) {
      console.error("Delete affiliate task error:", err);
      toast.error(err?.response?.data?.message || "Unable to delete affiliate task.");
    } finally {
      setBusy(false);
    }
  };

  const renderPagination = ({ page, pageCount, total, onPageChange }) => {
    if (loading || total <= HEISTS_PER_PAGE) return null;

    return (
      <div className={styles.pagination}>
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label="Previous heists page"
        >
          <FaChevronLeft />
        </button>
        <span>
          Page {formatNum(page)} of {formatNum(pageCount)}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(pageCount, page + 1))}
          disabled={page >= pageCount}
          aria-label="Next heists page"
        >
          <FaChevronRight />
        </button>
      </div>
    );
  };

  const renderDemoPlayersPanel = ({ className = "", ...panelProps } = {}) => (
    <article className={`${styles.detailPanel} ${className}`} {...panelProps}>
      <div className={styles.panelHead}>
        <div>
          <p className={styles.kicker}>Marketing</p>
          <h2>Demo leaderboard players</h2>
        </div>
        <div className={styles.inlineActions}>
          <span className={styles.status}>{formatNum(demoUsers.length)} demo</span>
          <button
            type="button"
            className={`${styles.collapseBtn} ${
              collapsedSections.marketing ? styles.collapsed : ""
            }`}
            onClick={() => toggleCollapsedSection("marketing")}
            aria-label={collapsedSections.marketing ? "Expand marketing" : "Collapse marketing"}
          >
            <FaChevronDown />
          </button>
        </div>
      </div>

      {!collapsedSections.marketing ? (
        <>
          <form className={styles.demoUserForm} onSubmit={autoAddDemoUsers}>
            <label className={styles.field}>
              <span>Number of demo users</span>
              <input
                type="number"
                min="1"
                max="100"
                value={autoDemoForm.count}
                onChange={(event) =>
                  setAutoDemoForm((prev) => ({ ...prev, count: event.target.value }))
                }
                required
              />
            </label>
            <label className={styles.field}>
              <span>Correct answer rate (%)</span>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={autoDemoForm.answer_rate}
                onChange={(event) =>
                  setAutoDemoForm((prev) => ({ ...prev, answer_rate: event.target.value }))
                }
                required
              />
            </label>
            <label className={styles.field}>
              <span>Minimum time per user (seconds)</span>
              <input
                type="number"
                min="1"
                value={autoDemoForm.time_seconds}
                onChange={(event) =>
                  setAutoDemoForm((prev) => ({ ...prev, time_seconds: event.target.value }))
                }
                required
              />
            </label>
            <button
              type="submit"
              className={styles.primaryBtn}
              disabled={busy || !selectedId || demoQuestionLimit <= 0}
            >
              <FaUsers />
              <span>{busy ? "Adding..." : "Auto add users"}</span>
            </button>
          </form>
          <p className={styles.softNote}>
            The system randomly selects unused active demo users, gives each one a different time
            at or above the minimum, generates their results, fills seats, and starts the countdown
            when the minimum seat target is reached.
          </p>

          <form className={styles.demoBankForm} onSubmit={(event) => event.preventDefault()}>
            <label className={styles.field}>
              <span>Add reusable demo name</span>
              <input
                value={demoBankName}
                onChange={(event) => setDemoBankName(event.target.value)}
                placeholder="Maya Stone"
              />
            </label>
            <button type="button" className={styles.softBtn} onClick={createDemoBankUser} disabled={busy || !demoBankName.trim()}>
              <FaPlus />
              <span>Save user</span>
            </button>
          </form>

          <div className={styles.rows}>
            {demoUserBank.length ? (
              <div className={styles.demoBankStrip}>
                {demoUserBank.slice(0, 8).map((demoUser) => (
                  <span className={styles.demoChipGroup} key={demoUser.id}>
                    <button
                      type="button"
                      className={Number(demoUser.is_active) ? styles.demoChip : styles.demoChipOff}
                      onClick={() => toggleDemoBankUser(demoUser)}
                      disabled={busy}
                      title={Number(demoUser.is_active) ? "Click to hide from picker" : "Click to show in picker"}
                    >
                      {demoUser.display_name}
                    </button>
                    <button type="button" className={styles.iconMiniBtn} onClick={() => renameDemoBankUser(demoUser)} disabled={busy}>
                      <FaEdit />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}
            {demoUsers.length ? (
              demoUsers.map((demoUser) => (
                <div className={styles.dataRow} key={demoUser.id}>
                  <span>
                    <strong>{demoUser.display_name}</strong>
                    <small>
                      {formatNum(demoUser.correct_count)} correct · {formatNum(demoUser.wrong_count)} wrong · {formatNum(demoUser.total_time_seconds)}s
                    </small>
                    <small>Submitted {formatDate(demoUser.submitted_at)}</small>
                  </span>
                  <div className={styles.rowActions}>
                    <em>demo</em>
                    <button type="button" onClick={() => deleteDemoUser(demoUser)} disabled={busy}>
                      <FaTrash />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className={styles.emptyState}>No demo players yet.</div>
            )}
          </div>
        </>
      ) : null}
    </article>
  );

  return (
    <div className={styles.page}>
      <AdminNavbar />
      <main className={styles.main}>
        <AdminPageHeader
          kicker="Admin Heists"
          title={
            isContentPage
              ? "Name and description bank"
              : isQuestionBankPage
                ? "Question bank"
                : isPromoPage
                  ? "Promo codes"
                  : isArchivePage
                    ? "Completed heists"
                    : "Heist control room"
          }
          description={
            isContentPage
              ? "Manage reusable heist names and descriptions."
              : isQuestionBankPage
                ? "Manage reusable True/False questions for heists."
                : isPromoPage
                  ? "Create CopUp Jr promo codes for heist-only entry credits."
                  : isArchivePage
                    ? "Review completed heists and past results."
                    : "Create True/False heists, assign unused bank questions, start countdowns, finalize winners, and track affiliate tasks."
          }
          onRefresh={loadHeists}
          refreshing={loading || busy}
          refreshingLabel="Loading..."
          error={error}
          onRetry={loadHeists}
        />

        <nav className={styles.subNav} aria-label="Heist admin sections">
          {heistNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? styles.subNavActive : styles.subNavLink)}
            >
              <span className={styles.subNavIcon}>{item.icon}</span>
              <span>
                <strong>{item.title}</strong>
                <small>{item.note}</small>
              </span>
            </NavLink>
          ))}
        </nav>

        <section className={styles.statsGrid}>
          <button type="button" onClick={() => setHeistStatusFilter("all")}>
            <span>Total</span>
            <strong>{formatNum(totals.all)}</strong>
          </button>
          <button type="button" onClick={() => setHeistStatusFilter("pending")}>
            <span>Pending</span>
            <strong>{formatNum(totals.pending)}</strong>
          </button>
          <button type="button" onClick={() => setHeistStatusFilter("started")}>
            <span>Started</span>
            <strong>{formatNum(totals.started)}</strong>
          </button>
          <button type="button" onClick={() => setHeistStatusFilter("all")}>
            <span>Completed</span>
            <strong>{formatNum(totals.completed)}</strong>
          </button>
          <button type="button" onClick={() => setHeistStatusFilter("all")}>
            <span>Unused bank</span>
            <strong>{formatNum(unusedBankCount)}</strong>
          </button>
          <button type="button" onClick={() => setHeistStatusFilter("all")}>
            <span>Content bank</span>
            <strong>{formatNum(activeContentCount)}</strong>
          </button>
          <button type="button" onClick={() => setHeistStatusFilter("all")}>
            <span>Promo codes</span>
            <strong>{formatNum(activePromoCount)}</strong>
          </button>
        </section>

        {isContentPage ? (
          <section className={styles.detailPanel}>
            <div className={styles.panelHead}>
              <div>
                <p className={styles.kicker}>Bank</p>
                <h2>Name and description bank</h2>
              </div>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => setContentModalOpen(true)}
                disabled={busy}
              >
                <FaPlus />
                <span>Add content</span>
              </button>
            </div>

            <div className={styles.metaGrid}>
              <div><span>Total</span><strong>{formatNum(contentBankSummary?.total)}</strong></div>
              <div><span>Active</span><strong>{formatNum(contentBankSummary?.active)}</strong></div>
              <div><span>Inactive</span><strong>{formatNum(contentBankSummary?.inactive)}</strong></div>
            </div>

            <div className={styles.rowsWide}>
              {contentBank.length ? (
                contentBank.map((item) => (
                  <div className={styles.dataRow} key={item.id}>
                    <span>
                      <strong>{item.name}</strong>
                      <small>{item.description}</small>
                    </span>
                    <div className={styles.rowActions}>
                      <em>{item.is_active ? "active" : "inactive"}</em>
                      <button type="button" onClick={() => deleteContent(item)} disabled={busy}>
                        <FaTrash />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className={styles.emptyState}>No saved heist content yet.</div>
              )}
            </div>
          </section>
        ) : null}

        {isQuestionBankPage ? (
          <section className={styles.detailPanel}>
            <div className={styles.panelHead}>
              <div>
                <p className={styles.kicker}>Bank</p>
                <h2>Question bank</h2>
              </div>
              <div className={styles.inlineActions}>
                <button type="button" className={styles.softBtn} onClick={toggleAllUnusedBankQuestions} disabled={busy || !questionBank.some((question) => question.usage_status === "unused")}>
                  {questionBank.filter((question) => question.usage_status === "unused").length > 0 && questionBank.filter((question) => question.usage_status === "unused").every((question) => selectedBankQuestionIds.includes(question.id)) ? "Clear selection" : "Select unused"}
                </button>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={() => setQuestionsModalOpen(true)}
                  disabled={busy}
                >
                  <FaPlus />
                  <span>Add questions</span>
                </button>
                <button type="button" className={styles.softBtn} onClick={loadQuestionBank} disabled={busy} aria-label="Refresh question bank" title="Refresh question bank">
                  <FaRedoAlt />
                </button>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {selectedBankQuestionIds.length ? (
                <motion.div className={styles.selectionBar} initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }} layout>
                  <strong>{formatNum(selectedBankQuestionIds.length)} selected</strong>
                  <button type="button" onClick={deleteSelectedBankQuestions} disabled={busy}><FaTrash /> Delete selected</button>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className={styles.metaGrid}>
              <div><span>Total</span><strong>{formatNum(questionBankSummary?.total)}</strong></div>
              <div><span>Unused</span><strong>{formatNum(questionBankSummary?.unused)}</strong></div>
              <div><span>Assigned</span><strong>{formatNum(questionBankSummary?.assigned)}</strong></div>
            </div>

            <div className={styles.rowsWide}>
              {questionBank.length ? (
                questionBank.map((question) => (
                  <motion.div layout className={`${styles.dataRow} ${styles.bankQuestionRow} ${selectedBankQuestionIds.includes(question.id) ? styles.dataRowSelected : ""}`} key={question.id} onTouchStart={(event) => { event.currentTarget.dataset.swipeStart = String(event.touches[0]?.clientX ?? ""); }} onTouchEnd={(event) => { const startX = Number(event.currentTarget.dataset.swipeStart); const endX = event.changedTouches[0]?.clientX; if (Number.isFinite(startX) && endX !== undefined && startX - endX > 70 && question.usage_status === "unused") toggleBankQuestion(question.id); delete event.currentTarget.dataset.swipeStart; }}>
                    {question.usage_status === "unused" ? <input className={styles.bankQuestionCheck} type="checkbox" checked={selectedBankQuestionIds.includes(question.id)} onChange={() => toggleBankQuestion(question.id)} aria-label={`Select question ${question.question_text}`} /> : <span className={styles.bankQuestionCheckSpacer} />}
                    <span>
                      <strong>{question.question_text}</strong>
                      <small>
                        {question.usage_status === "unused"
                          ? "unused"
                          : `assigned to ${question.heist_name || "heist"}`}
                      </small>
                    </span>
                    <div className={styles.rowActions}>
                      <em>{question.correct_answer}</em>
                      {question.usage_status === "unused" ? (
                        <button type="button" onClick={() => deleteBankQuestion(question)} disabled={busy}>
                          <FaTrash />
                        </button>
                      ) : null}
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className={styles.emptyState}>No bank questions yet.</div>
              )}
            </div>
          </section>
        ) : null}

        {isPromoPage ? (
          <section className={styles.detailPanel}>
            <div className={styles.panelHead}>
              <div>
                <p className={styles.kicker}>CopUp Jr</p>
                <h2>Promo codes</h2>
              </div>
              <button type="button" className={styles.softBtn} onClick={loadPromoCodes} disabled={busy} aria-label="Refresh promo codes" title="Refresh promo codes">
                <FaRedoAlt />
              </button>
            </div>

            <div className={styles.metaGrid}>
              <div><span>Total</span><strong>{formatNum(promoSummary?.total)}</strong></div>
              <div><span>Active</span><strong>{formatNum(promoSummary?.active)}</strong></div>
              <div><span>Redemptions</span><strong>{formatNum(promoSummary?.redemptions)}</strong></div>
            </div>

            <form className={styles.promoForm} onSubmit={createPromoCode}>
              <label className={styles.field}>
                <span>Code</span>
                <input name="code" value={promoForm.code} onChange={updatePromoForm} placeholder="HEISTJR" />
              </label>
              <label className={styles.field}>
                <span>CopUp Jr amount</span>
                <input type="number" name="copup_jr_amount" min="1" value={promoForm.copup_jr_amount} onChange={updatePromoForm} />
              </label>
              <label className={styles.field}>
                <span>Max uses</span>
                <input type="number" name="max_redemptions" min="1" value={promoForm.max_redemptions} onChange={updatePromoForm} placeholder="Unlimited" />
              </label>
              <label className={styles.field}>
                <span>Expires at</span>
                <input type="datetime-local" name="expires_at" value={promoForm.expires_at} onChange={updatePromoForm} />
              </label>
              <label className={styles.checkField}>
                <input type="checkbox" name="is_active" checked={promoForm.is_active} onChange={updatePromoForm} />
                <span>Active</span>
              </label>
              <button type="submit" className={styles.primaryBtn} disabled={busy}>
                <FaPlus />
                <span>Create code</span>
              </button>
            </form>

            <div className={styles.rowsWide}>
              {promoCodes.length ? (
                promoCodes.map((promoCode) => {
                  const expired = promoCode.expires_at && new Date(promoCode.expires_at).getTime() <= Date.now();
                  const maxUses = promoCode.max_redemptions ? formatNum(promoCode.max_redemptions) : "Unlimited";
                  return (
                    <div className={styles.dataRow} key={promoCode.id}>
                      <span>
                        <strong>{promoCode.code}</strong>
                        <small>
                          {formatNum(promoCode.copup_jr_amount)} CopUp Jr · {formatNum(promoCode.redemption_count)} / {maxUses} used
                        </small>
                        <small>
                          {promoCode.expires_at ? `Expires ${formatDate(promoCode.expires_at)}` : "No expiry"} · created {formatDate(promoCode.created_at)}
                        </small>
                      </span>
                      <div className={styles.rowActions}>
                        <em>{Number(promoCode.is_active) && !expired ? "active" : expired ? "expired" : "inactive"}</em>
                        <button type="button" onClick={() => editPromoCode(promoCode)} disabled={busy}>
                          <FaEdit />
                        </button>
                        <button type="button" onClick={() => togglePromoCode(promoCode)} disabled={busy}>
                          {Number(promoCode.is_active) ? "Disable" : "Enable"}
                        </button>
                        <button type="button" onClick={() => expirePromoCode(promoCode)} disabled={busy || expired}>
                          Expire
                        </button>
                        <button type="button" onClick={() => deletePromoCode(promoCode)} disabled={busy}>
                          <FaTrash />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className={styles.emptyState}>No promo codes yet.</div>
              )}
            </div>
          </section>
        ) : null}

        {isMainPage ? (
          <>
        <section className={styles.workspace}>
          <section className={styles.mainPanel}>
            <div className={styles.panelHead}>
              <div>
                <p className={styles.kicker}>Manage</p>
                <h2>Active Heists</h2>
              </div>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => setCreateModalOpen(true)}
                disabled={busy}
              >
                <FaPlus />
                <span>New heist</span>
              </button>
            </div>

            <div className={styles.heistControls}>
              <label className={styles.searchBox}>
                <FaSearch />
                <input
                  value={heistSearch}
                  onChange={(event) => setHeistSearch(event.target.value)}
                  placeholder="Search heists, winners, status"
                />
              </label>
              <div className={styles.filterChips} aria-label="Filter heists by status">
                {HEIST_FILTERS.map((filter) => (
                  <button
                    type="button"
                    key={filter.value}
                    className={
                      heistStatusFilter === filter.value ? styles.filterChipActive : styles.filterChip
                    }
                    onClick={() => setHeistStatusFilter(filter.value)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.heistGrid}>
              {loading ? (
                <div className={styles.emptyState}>Loading heists...</div>
              ) : filteredActiveHeists.length ? (
                pagedActiveHeists.map((heist) => (
                  <button
                    type="button"
                    key={heist.id}
                    className={`${styles.heistCard} ${Number(selectedId) === Number(heist.id) ? styles.selectedCard : ""}`}
                    onClick={() => setSelectedId(heist.id)}
                  >
                    <span className={styles.status}>{heist.status}</span>
                    <strong>{heist.name}</strong>
                    <small>
                      {heist.reward_type === "product" ? `${heist.product_name || "Product"} prize` : `${formatNum(heist.prize_cop_points)} CP prize`} · {formatNum(heist.total_questions)} assigned questions
                    </small>
                    <span className={styles.cardStats}>
                      <em>{formatCapacity(heist)}</em>
                      <em>users {formatNum(heist.total_submissions)}</em>
                      <em>demo {formatNum(heist.total_demo_submissions)}</em>
                      <em>{formatTimerWindow(heist)}</em>
                    </span>
                  </button>
                ))
              ) : (
                <div className={styles.emptyState}>No active heists match this view.</div>
              )}
            </div>
            {renderPagination({
              page: activePage,
              pageCount: activePageCount,
              total: filteredActiveHeists.length,
              onPageChange: setActivePage,
            })}
          </section>
        </section>

	        <section className={styles.detailPanel}>
	          <div className={styles.panelHead}>
	            <div>
	              <p className={styles.kicker}>Automation</p>
	              <h2>Auto make heist</h2>
	            </div>
	            <div className={styles.inlineActions}>
	              <label className={styles.switchField}>
	                <input
	                  type="checkbox"
	                  name="is_enabled"
	                  checked={autoHeistForm.is_enabled}
	                  onChange={updateAutoHeistForm}
	                />
	                <span>{autoHeistForm.is_enabled ? "On" : "Off"}</span>
	              </label>
	              <button
	                type="button"
	                className={`${styles.collapseBtn} ${
	                  collapsedSections.automation ? styles.collapsed : ""
	                }`}
	                onClick={() => toggleCollapsedSection("automation")}
	                aria-label={
	                  collapsedSections.automation ? "Expand automation" : "Collapse automation"
	                }
	              >
	                <FaChevronDown />
	              </button>
	            </div>
	          </div>

	          {!collapsedSections.automation ? (
	            <form className={styles.autoHeistForm} onSubmit={saveAutoHeistSettings}>
	              <label className={styles.field}>
	                <span>Min users</span>
	                <input type="number" name="min_users" min="1" value={autoHeistForm.min_users} onChange={updateAutoHeistForm} />
	              </label>
	              <label className={styles.field}>
	                <span>Max users</span>
	                <input type="number" name="max_users" min="0" value={autoHeistForm.max_users} onChange={updateAutoHeistForm} placeholder="Blank for unlimited" />
	              </label>
	              <label className={styles.field}>
	                <span>Ticket CP</span>
	                <input type="number" name="ticket_price" min="0" value={autoHeistForm.ticket_price} onChange={updateAutoHeistForm} />
	              </label>
	              <label className={styles.field}>
	                <span>Prize CP</span>
	                <input type="number" name="prize_cop_points" min="0" value={autoHeistForm.prize_cop_points} onChange={updateAutoHeistForm} />
	              </label>
	              <label className={styles.field}>
	                <span>Questions per session</span>
	                <input type="number" name="questions_per_session" min="0" value={autoHeistForm.questions_per_session} onChange={updateAutoHeistForm} />
	              </label>
	              <label className={styles.field}>
	                <span>Countdown minutes</span>
	                <input type="number" name="countdown_duration_minutes" min="1" value={autoHeistForm.countdown_duration_minutes} onChange={updateAutoHeistForm} />
	              </label>
	              <div className={styles.autoHeistActions}>
	                <button type="submit" className={styles.primaryBtn} disabled={busy}>
	                  <FaSave />
	                  <span>{busy ? "Saving..." : "Save auto heist"}</span>
	                </button>
	                <button type="button" className={styles.softBtn} onClick={runAutoHeistNow} disabled={busy}>
	                  Make one now
	                </button>
	              </div>
	            </form>
	          ) : null}
	        </section>

        {activeDetailHeist ? (
          <section className={styles.mobileFlow} aria-label="Selected heist workflows">
            {workflowItems.map((item) => (
              <button
                type="button"
                key={item.id}
                className={activeWorkflow === item.id ? styles.flowActive : styles.flowItem}
                onClick={() => setActiveWorkflow(item.id)}
              >
                {item.icon}
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.note}</small>
                </span>
              </button>
            ))}
          </section>
        ) : null}

        {activeDetailHeist ? (
          <section className={styles.detailGrid}>
            <article
              className={`${styles.detailPanel} ${
                activeWorkflow !== "details" ? styles.flowHidden : ""
              }`}
              id="heist-details"
            >
              <div className={styles.panelHead}>
                <div>
                  <p className={styles.kicker}>Selected</p>
                  <h2>{activeDetailHeist.name}</h2>
                </div>
	                <div className={styles.inlineActions}>
	                  <button type="button" className={styles.softBtn} onClick={openEditModal} disabled={busy}>
	                    <FaEdit />
	                    <span>Edit</span>
	                  </button>
	                  <button
	                    type="button"
	                    className={`${styles.collapseBtn} ${
	                      collapsedSections.selected ? styles.collapsed : ""
	                    }`}
	                    onClick={() => toggleCollapsedSection("selected")}
	                    aria-label={
	                      collapsedSections.selected ? "Expand selected heist" : "Collapse selected heist"
	                    }
	                  >
	                    <FaChevronDown />
	                  </button>
	                  <FaTrophy />
	                </div>
	              </div>

	              {!collapsedSections.selected ? (
	                <>
	                  {activeDetailHeist.description ? (
	                    <p className={styles.detailCopy}>{activeDetailHeist.description}</p>
	                  ) : null}

	                  <div className={styles.metaGrid}>
	                    <div><span>Status</span><strong>{activeDetailHeist.status}</strong></div>
	                    <div><span>Prize</span><strong>{activeDetailHeist.reward_type === "product" ? activeDetailHeist.product_name || "Product reward" : `${formatNum(activeDetailHeist.prize_cop_points)} CP`}</strong></div>
	                    <div><span>Ticket</span><strong>{formatNum(activeDetailHeist.ticket_price)} CP</strong></div>
	                    <div><span>Min users</span><strong>{formatNum(activeDetailHeist.min_users)}</strong></div>
	                    <div><span>Max users</span><strong>{activeDetailHeist.max_users ? formatNum(activeDetailHeist.max_users) : "Unlimited"}</strong></div>
	                    <div><span>Participants</span><strong>{formatNum(activeDetailHeist.total_participants)}</strong></div>
	                    <div><span>Demo users</span><strong>{formatNum(activeDetailHeist.total_demo_submissions)}</strong></div>
	                    <div><span>Joined only</span><strong>{formatNum(activeDetailHeist.joined_participants)}</strong></div>
	                    <div><span>Submitted</span><strong>{formatNum(activeDetailHeist.submitted_participants)}</strong></div>
	                    <div><span>Assigned questions</span><strong>{formatNum(activeDetailHeist.total_questions)}</strong></div>
	                    <div>
	                      <span>Question target</span>
	                      <strong>
	                        {Number(activeDetailHeist.questions_per_session) > 0
	                          ? formatNum(activeDetailHeist.questions_per_session)
	                          : "All"}
	                      </strong>
	                    </div>
	                    <div><span>Countdown</span><strong>{formatDurationMinutes(activeDetailHeist.countdown_duration_minutes)}</strong></div>
	                    <div><span>Timer start</span><strong>{formatDate(activeDetailHeist.countdown_started_at)}</strong></div>
	                    <div><span>Timer end</span><strong>{formatDate(activeDetailHeist.countdown_ends_at)}</strong></div>
	                    <div><span>Starts at</span><strong>{formatDate(activeDetailHeist.starts_at)}</strong></div>
	                    <div><span>Ends at</span><strong>{formatDate(activeDetailHeist.ends_at)}</strong></div>
	                    <div><span>Winner</span><strong>{activeDetailHeist.winner_full_name || activeDetailHeist.winner_username || "Not decided"}</strong></div>
	                    <div><span>Created by</span><strong>{activeDetailHeist.created_by_full_name || activeDetailHeist.created_by_username || "Unknown"}</strong></div>
	                    <div><span>Created</span><strong>{formatDate(activeDetailHeist.created_at)}</strong></div>
	                  </div>

	                  <div className={styles.statusBox}>
	                    <input
	                      type="number"
	                      min="0"
	                      max={questions.length + unusedBankCount || undefined}
	                      value={sessionQuestionCount}
	                      onChange={(event) => setSessionQuestionCount(event.target.value)}
	                      aria-label="Questions per session"
	                      title="Assign unused bank questions to this heist."
	                    />
	                    <button type="button" className={styles.softBtn} onClick={saveSessionQuestionCount} disabled={busy}>
	                      Assign questions
	                    </button>
	                    <select value={statusValue} onChange={(event) => setStatusValue(event.target.value)}>
	                      <option value="pending">pending</option>
	                      <option value="hold">hold</option>
	                      <option value="started">started</option>
	                      <option value="completed">completed</option>
	                      <option value="cancelled">cancelled</option>
	                    </select>
	                    <button type="button" className={styles.softBtn} onClick={updateStatus} disabled={busy}>
	                      Update status
	                    </button>
	                    <button type="button" className={styles.finalizeBtn} onClick={requestFinalizeHeist} disabled={busy}>
	                      Finalize winner
	                    </button>
	                  </div>
	                </>
	              ) : null}
	            </article>

            <article
              className={`${styles.detailPanel} ${
                activeWorkflow !== "players" ? styles.flowHidden : ""
              }`}
              id="heist-players"
            >
              <div className={styles.panelHead}>
                <div>
                  <p className={styles.kicker}>Players</p>
                  <h2>Joined users</h2>
                </div>
                <FaUsers />
              </div>

              <div className={styles.rows}>
                {detailLoading ? (
                  <div className={styles.emptyState}>Loading participants...</div>
                ) : participants.length ? (
                  participants.map((participant) => (
                    <div className={styles.dataRow} key={participant.id}>
                      <span>
                        <strong>{participant.full_name || participant.username}</strong>
                        <small>
                          @{participant.username}
                          {participant.email ? ` · ${participant.email}` : ""}
                        </small>
                        <small>
                          Joined {formatDate(participant.joined_at)}
                          {participant.affiliate_username
                            ? ` · referred by ${participant.affiliate_full_name || participant.affiliate_username}`
                            : ""}
                        </small>
                        {participant.submission_id ? (
                          <small>
                            Score {formatNum(participant.correct_count)}/{formatNum(
                              Number(participant.correct_count || 0) +
                                Number(participant.wrong_count || 0) +
                                Number(participant.unanswered_count || 0)
                            )} · {formatNum(participant.score_percent)}% · {formatNum(participant.total_time_seconds)}s
                          </small>
                        ) : null}
                      </span>
                      <div className={styles.rowActions}>
                        <em>{participant.status}</em>
                        {participant.submission_status ? <em>{participant.submission_status}</em> : null}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className={styles.emptyState}>No joined users yet.</div>
                )}
              </div>
            </article>

            {renderDemoPlayersPanel({
              id: "heist-demo",
              className: activeWorkflow !== "demo" ? styles.flowHidden : "",
            })}

            <article
              className={`${styles.detailPanel} ${
                activeWorkflow !== "questions" ? styles.flowHidden : ""
              }`}
              id="heist-questions"
            >
              <div className={styles.panelHead}>
                <div>
                  <p className={styles.kicker}>Questions</p>
                  <h2>Assigned question set</h2>
                </div>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={() => setQuestionsModalOpen(true)}
                  disabled={busy}
                >
                  <FaPlus />
                  <span>Add bank questions</span>
                </button>
              </div>

              <div className={styles.rows}>
                {detailLoading ? (
                  <div className={styles.emptyState}>Loading questions...</div>
                ) : questions.length ? (
                  questions.map((question) => (
                    <div className={styles.dataRow} key={question.id}>
                      <span>
                        <strong>{question.question_text}</strong>
                        <small>Order is shuffled per player · {question.is_active ? "active" : "inactive"}</small>
                      </span>
                      <div className={styles.rowActions}>
                        <em>{question.correct_answer}</em>
                        <button type="button" onClick={() => deleteQuestion(question)} disabled={busy}>
                          <FaTrash />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className={styles.emptyState}>No questions yet.</div>
                )}
              </div>
            </article>

            <article
              className={`${styles.detailPanel} ${
                activeWorkflow !== "affiliate" ? styles.flowHidden : ""
              }`}
              id="heist-rewards"
            >
              <div className={styles.panelHead}>
                <div>
                  <p className={styles.kicker}>Affiliate</p>
                  <h2>Reward tasks</h2>
                </div>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={() => setTaskModalOpen(true)}
                  disabled={busy}
                >
                  <FaPlus />
                  <span>Create task</span>
                </button>
              </div>

              <div className={styles.rows}>
                {tasks.length ? (
                  tasks.map((task) => (
                    <div className={styles.dataRow} key={task.id}>
                      <span>
                        <strong>{formatNum(task.required_joins)} joins</strong>
                        <small>{formatNum(task.reward_cop_points)} CP reward</small>
                      </span>
                      <div className={styles.rowActions}>
                        <button type="button" onClick={() => toggleTask(task)}>
                          {Number(task.is_active) ? "Active" : "Inactive"}
                        </button>
                        <button type="button" onClick={() => deleteTask(task)}><FaTrash /></button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className={styles.emptyState}>No affiliate tasks yet.</div>
                )}
              </div>
            </article>

            <article
              className={`${styles.detailPanel} ${
                activeWorkflow !== "affiliate" ? styles.flowHidden : ""
              }`}
              id="heist-progress"
            >
              <div className={styles.panelHead}>
                <div>
                  <p className={styles.kicker}>Progress</p>
                  <h2>Affiliate progress</h2>
                </div>
                <FaUsers />
              </div>

              <div className={styles.rows}>
                {progress.length ? (
                  progress.map((row, index) => (
                    <div className={styles.dataRow} key={`${row.task_id}-${row.progress_id || index}`}>
                      <span>
                        <strong>{row.username || "No progress yet"}</strong>
                        <small>
                          {formatNum(row.current_joins)} / {formatNum(row.required_joins)} joins · {formatNum(row.reward_cop_points)} CP
                        </small>
                      </span>
                      <em>{row.is_completed ? "complete" : "open"}</em>
                    </div>
                  ))
                ) : (
                  <div className={styles.emptyState}>No progress yet.</div>
                )}
              </div>
            </article>
          </section>
        ) : null}

	        {activeDetailHeist ? (
            <motion.section
	            className={`${styles.mobileActionBar} ${
	              mobileActionAwake ? "" : styles.mobileActionBarIdle
	            }`}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: mobileActionAwake ? 1 : 0.42, y: 0, scale: mobileActionAwake ? 1 : 0.985 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
	            style={
	              mobileActionPosition
	                ? {
	                    left: `${mobileActionPosition.x}px`,
	                    top: `${mobileActionPosition.y}px`,
	                    right: "auto",
	                    bottom: "auto",
	                  }
	                : undefined
	            }
	            onPointerEnter={wakeMobileActions}
	            onFocusCapture={wakeMobileActions}
	            aria-label="Mobile heist actions"
	          >
	            <button
	              type="button"
	              className={styles.dragActionBtn}
	              onPointerDown={startMobileActionDrag}
	              onPointerMove={moveMobileActionBar}
	              onPointerUp={stopMobileActionDrag}
	              onPointerCancel={stopMobileActionDrag}
	              aria-label="Move quick tools"
	            >
	              <FaGripVertical />
	            </button>
	            <button
	              type="button"
	              onClick={() => {
	                wakeMobileActions();
	                setCreateModalOpen(true);
	              }}
	              disabled={busy}
	            >
	              <FaPlus />
	              <span>New</span>
	            </button>
	            <button
	              type="button"
	              onClick={() => {
	                wakeMobileActions();
	                openEditModal();
	              }}
	              disabled={busy}
	            >
	              <FaEdit />
	              <span>Edit</span>
	            </button>
	            <button
	              type="button"
	              onClick={() => {
	                wakeMobileActions();
	                setActiveWorkflow("details");
	              }}
	              disabled={busy}
	            >
	              <FaTags />
	              <span>Status</span>
	            </button>
	            <button
	              type="button"
	              onClick={() => {
	                wakeMobileActions();
	                requestFinalizeHeist();
	              }}
	              disabled={busy}
	            >
	              <FaTrophy />
	              <span>Finalize</span>
	            </button>
            </motion.section>
        ) : null}
          </>
        ) : null}

        {isArchivePage ? (
          <>
            <section className={styles.workspace}>
              <section className={styles.mainPanel}>
                <div className={styles.panelHead}>
                  <div>
                    <p className={styles.kicker}>Archive</p>
                    <h2>Completed Heists</h2>
                  </div>
                  <span className={styles.status}>{formatNum(completedHeists.length)} completed</span>
                </div>

                <div className={styles.heistControls}>
                  <label className={styles.searchBox}>
                    <FaSearch />
                    <input
                      value={heistSearch}
                      onChange={(event) => setHeistSearch(event.target.value)}
                      placeholder="Search completed heists or winners"
                    />
                  </label>
                </div>

                <div className={styles.heistGrid}>
                  {loading ? (
                    <div className={styles.emptyState}>Loading completed heists...</div>
                  ) : filteredCompletedHeists.length ? (
                    pagedCompletedHeists.map((heist) => (
                      <button
                        type="button"
                        key={heist.id}
                        className={`${styles.heistCard} ${Number(selectedId) === Number(heist.id) ? styles.selectedCard : ""}`}
                        onClick={() => setSelectedId(heist.id)}
                      >
                        <span className={styles.status}>{heist.status}</span>
                        <strong>{heist.name}</strong>
                        <small>
                          {heist.reward_type === "product" ? `${heist.product_name || "Product"} prize` : `${formatNum(heist.prize_cop_points)} CP prize`} · {formatNum(heist.total_questions)} assigned questions
                        </small>
                        <span className={styles.cardStats}>
                          <em>{formatCapacity(heist)}</em>
                          <em>users {formatNum(heist.total_submissions)}</em>
                          <em>demo {formatNum(heist.total_demo_submissions)}</em>
                          <em>{formatTimerWindow(heist)}</em>
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className={styles.emptyState}>No completed heists match this search.</div>
                  )}
                </div>
                {renderPagination({
                  page: completedPage,
                  pageCount: completedPageCount,
                  total: filteredCompletedHeists.length,
                  onPageChange: setCompletedPage,
                })}
              </section>
            </section>
            {activeDetailHeist?.status === "completed" ? (
              <section className={styles.detailGrid}>
                {renderDemoPlayersPanel()}
              </section>
            ) : completedHeists.length ? (
              <section className={styles.detailPanel}>
                <div className={styles.emptyState}>Select a completed heist to add demo leaderboard players.</div>
              </section>
            ) : null}
          </>
        ) : null}

        <Modal
          open={createModalOpen}
          title="Create heist"
          subtitle="Set the entry price, prize, player target, and countdown."
          size="lg"
          onClose={() => !busy && setCreateModalOpen(false)}
          disableClose={busy}
          footer={
            <>
              <button type="button" className={styles.softBtn} onClick={() => setCreateModalOpen(false)} disabled={busy}>
                Cancel
              </button>
              <button type="submit" form="create-heist-form" className={styles.primaryBtn} disabled={busy}>
                <FaSave />
                <span>{busy ? "Saving..." : "Create heist"}</span>
              </button>
            </>
          }
        >
          <form id="create-heist-form" className={`${styles.form} ${styles.modalForm}`} onSubmit={createHeist}>
            <label className={styles.field}>
              <span>Use saved name and description</span>
              <select
                defaultValue=""
                onChange={(event) => {
                  applyContentTemplate("create", event.target.value);
                  event.target.value = "";
                }}
              >
                <option value="">Select from content bank</option>
                {contentBank
                  .filter((item) => item.is_active)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
            </label>

            <label className={styles.field}>
              <span>Name</span>
              <input name="name" value={createForm.name} onChange={updateCreateForm} placeholder="Weekend Heist" />
            </label>

            <label className={styles.field}>
              <span>Description</span>
              <textarea
                name="description"
                value={createForm.description}
                onChange={updateCreateForm}
                placeholder="Fast true/false run for CopUpCoin rewards."
              />
            </label>

            <div className={styles.twoCol}>
              <label className={styles.field}>
                <span>Min users</span>
                <input type="number" name="min_users" min="1" value={createForm.min_users} onChange={updateCreateForm} />
              </label>
              <label className={styles.field}>
                <span>Max users</span>
                <input
                  type="number"
                  name="max_users"
                  min="0"
                  value={createForm.max_users}
                  onChange={updateCreateForm}
                  placeholder="0 or blank for unlimited"
                />
              </label>
            </div>

            <div className={styles.twoCol}>
              <label className={styles.field}>
                <span>Reward mode</span>
                <select name="reward_type" value={createForm.reward_type} onChange={updateCreateForm}>
                  <option value="cash">Cash · CopUpCoin</option><option value="product">Physical product</option>
                </select>
              </label>
              {createForm.reward_type === "product" ? <label className={styles.field}>
                <span>Product Bank reward</span>
                <select name="product_id" value={createForm.product_id} onChange={updateCreateForm} required>
                  <option value="">Select product</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}{product.sku ? ` · ${product.sku}` : ""}</option>)}
                </select>
                <button type="button" className={styles.softBtn} onClick={() => setInlineProductOpen((open) => !open)}><FaPlus /> Add new product</button>
              </label> : null}
            </div>
            {createForm.reward_type === "product" && inlineProductOpen ? <div className={styles.detailPanel}>
              <strong>Save new Product Bank item</strong>
              <div className={styles.twoCol}><label className={styles.field}><span>Product name</span><input value={inlineProduct.name} onChange={(e) => setInlineProduct({...inlineProduct,name:e.target.value})}/></label><label className={styles.field}><span>SKU (optional)</span><input value={inlineProduct.sku} onChange={(e) => setInlineProduct({...inlineProduct,sku:e.target.value})}/></label></div>
              <label className={styles.field}><span>Description</span><textarea value={inlineProduct.description} onChange={(e) => setInlineProduct({...inlineProduct,description:e.target.value})}/></label>
              <label className={styles.field}><span>Images (first image is primary)</span><input type="file" accept="image/*" multiple onChange={(e) => setInlineProduct({...inlineProduct,images:[...e.target.files]})}/></label>
              <button type="button" className={styles.primaryBtn} disabled={busy} onClick={saveInlineProduct}>Save and select product</button>
            </div> : null}

            <div className={styles.twoCol}>
              <label className={styles.field}>
                <span>Ticket CP</span>
                <input type="number" name="ticket_price" min="0" value={createForm.ticket_price} onChange={updateCreateForm} />
              </label>
              {createForm.reward_type === "cash" ? <label className={styles.field}>
                <span>Prize CP</span>
                <input type="number" name="prize_cop_points" min="0" value={createForm.prize_cop_points} onChange={updateCreateForm} />
              </label> : null}
            </div>

            <div className={styles.twoCol}>
              <label className={styles.field}>
                <span>Questions per session</span>
                <input
                  type="number"
                  name="questions_per_session"
                  min="0"
                  value={createForm.questions_per_session}
                  onChange={updateCreateForm}
                  placeholder="0 means all questions"
                />
              </label>
            </div>

            <div className={styles.twoCol}>
              <label className={styles.field}>
                <span>Countdown minutes</span>
                <input
                  type="number"
                  name="countdown_duration_minutes"
                  min="1"
                  value={createForm.countdown_duration_minutes}
                  onChange={updateCreateForm}
                />
              </label>
            </div>

            <div className={styles.scheduleGrid}>
              <SchedulePicker
                label="Starts at"
                value={createForm.starts_at}
                onDateChange={(value) => updateScheduleField("create", "starts_at", "date", value)}
                onTimeChange={(value) => updateScheduleField("create", "starts_at", "time", value)}
              />
              <SchedulePicker
                label="Ends at"
                value={createForm.ends_at}
                onDateChange={(value) => updateScheduleField("create", "ends_at", "date", value)}
                onTimeChange={(value) => updateScheduleField("create", "ends_at", "time", value)}
              />
            </div>
          </form>
        </Modal>

        <Modal
          open={editModalOpen}
          title="Update heist"
          subtitle={activeDetailHeist ? `Edit ${activeDetailHeist.name}.` : "Select a heist first."}
          size="lg"
          onClose={() => !busy && setEditModalOpen(false)}
          disableClose={busy}
          footer={
            <>
              <button type="button" className={styles.softBtn} onClick={() => setEditModalOpen(false)} disabled={busy}>
                Cancel
              </button>
              <button type="submit" form="edit-heist-form" className={styles.primaryBtn} disabled={busy || !activeDetailHeist}>
                <FaSave />
                <span>{busy ? "Saving..." : "Update heist"}</span>
              </button>
            </>
          }
        >
          <form id="edit-heist-form" className={`${styles.form} ${styles.modalForm}`} onSubmit={updateHeist}>
            <label className={styles.field}>
              <span>Use saved name and description</span>
              <select
                defaultValue=""
                onChange={(event) => {
                  applyContentTemplate("edit", event.target.value);
                  event.target.value = "";
                }}
              >
                <option value="">Select from content bank</option>
                {contentBank
                  .filter((item) => item.is_active)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
            </label>

            <label className={styles.field}>
              <span>Name</span>
              <input name="name" value={editForm.name} onChange={updateEditForm} placeholder="Weekend Heist" />
            </label>

            <label className={styles.field}>
              <span>Description</span>
              <textarea
                name="description"
                value={editForm.description}
                onChange={updateEditForm}
                placeholder="Fast true/false run for CopUpCoin rewards."
              />
            </label>

            <div className={styles.twoCol}>
              <label className={styles.field}>
                <span>Min users</span>
                <input type="number" name="min_users" min="1" value={editForm.min_users} onChange={updateEditForm} />
              </label>
              <label className={styles.field}>
                <span>Max users</span>
                <input
                  type="number"
                  name="max_users"
                  min="0"
                  value={editForm.max_users}
                  onChange={updateEditForm}
                  placeholder="0 or blank for unlimited"
                />
              </label>
            </div>

            <div className={styles.twoCol}>
              <label className={styles.field}>
                <span>Reward mode</span>
                <select name="reward_type" value={editForm.reward_type} onChange={updateEditForm}>
                  <option value="cash">Cash · CopUpCoin</option><option value="product">Physical product</option>
                </select>
              </label>
              {editForm.reward_type === "product" ? <label className={styles.field}>
                <span>Product Bank reward</span>
                <select name="product_id" value={editForm.product_id} onChange={updateEditForm} required>
                  <option value="">Select product</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}{product.sku ? ` · ${product.sku}` : ""}</option>)}
                </select>
                <NavLink to="/admin/heists/product-bank">Add a new product to Product Bank</NavLink>
              </label> : null}
            </div>

            <div className={styles.twoCol}>
              <label className={styles.field}>
                <span>Ticket CP</span>
                <input type="number" name="ticket_price" min="0" value={editForm.ticket_price} onChange={updateEditForm} />
              </label>
              {editForm.reward_type === "cash" ? <label className={styles.field}>
                <span>Prize CP</span>
                <input type="number" name="prize_cop_points" min="0" value={editForm.prize_cop_points} onChange={updateEditForm} />
              </label> : null}
            </div>

            <div className={styles.twoCol}>
              <label className={styles.field}>
                <span>Questions per session</span>
                <input
                  type="number"
                  name="questions_per_session"
                  min="0"
                  value={editForm.questions_per_session}
                  onChange={updateEditForm}
                  placeholder="0 means all questions"
                />
              </label>
            </div>

            <div className={styles.twoCol}>
              <label className={styles.field}>
                <span>Countdown minutes</span>
                <input
                  type="number"
                  name="countdown_duration_minutes"
                  min="1"
                  value={editForm.countdown_duration_minutes}
                  onChange={updateEditForm}
                />
              </label>
            </div>

            <div className={styles.scheduleGrid}>
              <SchedulePicker
                label="Starts at"
                value={editForm.starts_at}
                onDateChange={(value) => updateScheduleField("edit", "starts_at", "date", value)}
                onTimeChange={(value) => updateScheduleField("edit", "starts_at", "time", value)}
              />
              <SchedulePicker
                label="Ends at"
                value={editForm.ends_at}
                onDateChange={(value) => updateScheduleField("edit", "ends_at", "date", value)}
                onTimeChange={(value) => updateScheduleField("edit", "ends_at", "time", value)}
              />
            </div>
          </form>
        </Modal>

        <Modal
          open={finalizeModalOpen}
          title="Finalize heist"
          subtitle={
            activeDetailHeist
              ? `Confirm winner calculation and award for ${activeDetailHeist.name}.`
              : "Select a heist first."
          }
          size="md"
          onClose={() => !busy && setFinalizeModalOpen(false)}
          disableClose={busy}
          footer={
            <>
              <button
                type="button"
                className={styles.softBtn}
                onClick={() => setFinalizeModalOpen(false)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                type="button"
                className={styles.finalizeBtn}
                onClick={finalizeHeist}
                disabled={busy || !activeDetailHeist}
              >
                <FaTrophy />
                <span>{busy ? "Finalizing..." : "Finalize winner"}</span>
              </button>
            </>
          }
        >
          {activeDetailHeist ? (
            <div className={styles.finalizeModal}>
              <div className={styles.finalizeBadge}>
                <FaTrophy />
              </div>
              <div>
                <p className={styles.kicker}>Winner award</p>
                <h3>{activeDetailHeist.name}</h3>
                <p>
                  This will lock the result flow, calculate the winner from submitted results, and
                  award the configured prize.
                </p>
              </div>
              <div className={styles.finalizeGrid}>
                <div>
                  <span>Status</span>
                  <strong>{activeDetailHeist.status}</strong>
                </div>
                <div>
                  <span>Prize</span>
                  <strong>{activeDetailHeist.reward_type === "product" ? activeDetailHeist.product_name || "Product reward" : `${formatNum(activeDetailHeist.prize_cop_points)} CP`}</strong>
                </div>
                <div>
                  <span>Submitted</span>
                  <strong>{formatNum(activeDetailHeist.submitted_participants)}</strong>
                </div>
                <div>
                  <span>Current winner</span>
                  <strong>
                    {activeDetailHeist.winner_full_name ||
                      activeDetailHeist.winner_username ||
                      "Not decided"}
                  </strong>
                </div>
              </div>
            </div>
          ) : null}
        </Modal>

        <Modal
          open={contentModalOpen}
          title="Add heist content"
          subtitle="Save reusable heist names and descriptions for future heists."
          size="md"
          onClose={() => !busy && setContentModalOpen(false)}
          disableClose={busy}
          footer={
            <>
              <button type="button" className={styles.softBtn} onClick={() => setContentModalOpen(false)} disabled={busy}>
                Cancel
              </button>
              <button type="submit" form="add-content-form" className={styles.primaryBtn} disabled={busy}>
                Save content
              </button>
            </>
          }
        >
          <form id="add-content-form" className={`${styles.form} ${styles.modalForm}`} onSubmit={createContent}>
            <label className={styles.field}>
              <span>Name</span>
              <input
                name="name"
                value={contentForm.name}
                onChange={updateContentForm}
                placeholder="Weekend Heist"
              />
            </label>
            <label className={styles.field}>
              <span>Description</span>
              <textarea
                name="description"
                value={contentForm.description}
                onChange={updateContentForm}
                placeholder="Fast true/false run for CopUpCoin rewards."
              />
            </label>
            <label className={styles.checkField}>
              <input
                type="checkbox"
                name="is_active"
                checked={contentForm.is_active}
                onChange={updateContentForm}
              />
              <span>Active</span>
            </label>
          </form>
        </Modal>

        <Modal
          open={questionsModalOpen}
          title="Add bank questions"
          subtitle="Paste a batch or use rows. The frontend will format everything before sending it to the existing backend."
          size="xl"
          onClose={() => !busy && setQuestionsModalOpen(false)}
          disableClose={busy}
          footer={
            <>
              <button type="button" className={styles.softBtn} onClick={addQuestionRow} disabled={busy}>
                Add row
              </button>
              <button type="button" className={styles.softBtn} onClick={() => setQuestionsModalOpen(false)} disabled={busy}>
                Cancel
              </button>
              <button type="submit" form="add-questions-form" className={styles.primaryBtn} disabled={busy}>
                Save to bank
              </button>
            </>
          }
        >
          <form id="add-questions-form" className={`${styles.form} ${styles.modalForm}`} onSubmit={addQuestions}>
            <section className={styles.bulkQuestionBox}>
              <div className={styles.bulkQuestionHead}>
                <div>
                  <p className={styles.kicker}>Fast paste</p>
                  <h3>Dump questions in one box</h3>
                </div>
                <span>{formatNum(bulkQuestionPreview.length)} parsed</span>
              </div>
              <textarea
                value={bulkQuestionText}
                onChange={(event) => setBulkQuestionText(event.target.value)}
                placeholder="can a dog bark, true. woman is from the rib of man, true. the sky is green, false."
              />
              <div className={styles.bulkActions}>
                <button
                  type="button"
                  className={styles.softBtn}
                  onClick={applyBulkQuestionsToRows}
                  disabled={busy || !bulkQuestionText.trim()}
                >
                  Format into rows
                </button>
                <small>
                  Use: question, true. question, false. New lines also work.
                </small>
              </div>
              {bulkQuestionPreview.length ? (
                <div className={styles.bulkPreview}>
                  {bulkQuestionPreview.slice(0, 4).map((row, index) => (
                    <span key={`${row.question_text}-${index}`}>
                      <strong>{row.question_text}</strong>
                      <em>{row.correct_answer}</em>
                    </span>
                  ))}
                  {bulkQuestionPreview.length > 4 ? (
                    <small>+{formatNum(bulkQuestionPreview.length - 4)} more</small>
                  ) : null}
                </div>
              ) : null}
            </section>

            <div className={styles.questionRowsHead}>
              <div>
                <p className={styles.kicker}>Editable rows</p>
                <h3>Review or add manually</h3>
              </div>
            </div>
            {questionRows.map((row, index) => (
              <motion.div layout transition={{ type: "spring", stiffness: 360, damping: 30 }} className={styles.questionRow} key={row.clientKey} onDragOver={(event) => event.preventDefault()} onDrop={() => reorderQuestionRows(index)}>
                <button
                  type="button"
                  className={styles.questionDragHandle}
                  draggable={!busy}
                  aria-label={`Drag to reorder question ${index + 1}`}
                  title="Drag to reorder"
                  onDragStart={(event) => {
                    draggedQuestionIndexRef.current = index;
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", String(index));
                  }}
                  onDragEnd={() => { draggedQuestionIndexRef.current = null; }}
                >
                  <FaGripVertical />
                </button>
                <input
                  value={row.question_text}
                  onChange={(event) => updateQuestion(index, "question_text", event.target.value)}
                  placeholder={`Question ${index + 1}`}
                />
                <select
                  value={row.correct_answer}
                  onChange={(event) => updateQuestion(index, "correct_answer", event.target.value)}
                >
                  <option value="true">true</option>
                  <option value="false">false</option>
                </select>
                <input
                  type="number"
                  min="1"
                  value={row.sort_order}
                  onChange={(event) => updateQuestion(index, "sort_order", event.target.value)}
                />
                <button type="button" onClick={() => removeQuestionRow(index)} disabled={questionRows.length <= 1 || busy}>
                  <FaTrash />
                </button>
              </motion.div>
            ))}
          </form>
        </Modal>

        <Modal
          open={taskModalOpen}
          title="Create affiliate task"
          subtitle={activeDetailHeist ? `Reward users for referring joins to ${activeDetailHeist.name}.` : "Select a heist first."}
          size="md"
          onClose={() => !busy && setTaskModalOpen(false)}
          disableClose={busy}
          footer={
            <>
              <button type="button" className={styles.softBtn} onClick={() => setTaskModalOpen(false)} disabled={busy}>
                Cancel
              </button>
              <button type="submit" form="create-task-form" className={styles.primaryBtn} disabled={busy || !activeDetailHeist}>
                Create task
              </button>
            </>
          }
        >
          <form id="create-task-form" className={`${styles.taskForm} ${styles.modalForm}`} onSubmit={createTask}>
            <label className={styles.field}>
              <span>Required joins</span>
              <input
                type="number"
                min="1"
                value={taskForm.required_joins}
                onChange={(event) => setTaskForm((prev) => ({ ...prev, required_joins: event.target.value }))}
              />
            </label>
            <label className={styles.field}>
              <span>Reward CP</span>
              <input
                type="number"
                min="1"
                value={taskForm.reward_cop_points}
                onChange={(event) => setTaskForm((prev) => ({ ...prev, reward_cop_points: event.target.value }))}
              />
            </label>
            <label className={styles.checkField}>
              <input
                type="checkbox"
                checked={taskForm.is_active}
                onChange={(event) => setTaskForm((prev) => ({ ...prev, is_active: event.target.checked }))}
              />
              <span>Active</span>
            </label>
          </form>
        </Modal>
        <AdminDialog {...adminDialog.dialogProps} />
      </main>
    </div>
  );
}

export default function AdminHeists() {
  return (
    <ToastProvider>
      <AdminHeistsPage />
    </ToastProvider>
  );
}
