/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Sparkles, 
  Smartphone, 
  History, 
  RefreshCw, 
  Plus, 
  Trash2, 
  MessageSquare, 
  Grid, 
  BookOpen, 
  Settings, 
  AlertTriangle, 
  Check, 
  FileCode, 
  HelpCircle, 
  Coins, 
  Calculator, 
  Send,
  Edit2,
  X,
  Eye,
  CheckCircle2,
  Lock
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Transaction, QuickWidget, CashierRekap } from "./types";

export default function App() {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<"dashboard" | "numpad" | "wa_sim" | "rekap" | "widgets" | "python_dev">("dashboard");

  // State data
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [rekaps, setRekaps] = useState<CashierRekap[]>([]);
  const [startingCash, setStartingCash] = useState<number>(150000);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMess, setErrorMess] = useState<string | null>(null);

  // Smart Input Input State
  const [smartInputText, setSmartInputText] = useState("");
  const [smartParsing, setSmartParsing] = useState(false);
  const [parsedPreview, setParsedPreview] = useState<{
    description: string;
    amount: number;
    type: "CASH_IN" | "CASH_OUT";
    category: string;
    isFallback: boolean;
  } | null>(null);
  const [parseTimer, setParseTimer] = useState<number | null>(null);

  // Manual Transaction Form
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualDesc, setManualDesc] = useState("");
  const [manualAmount, setManualAmount] = useState("");
  const [manualType, setManualType] = useState<"CASH_IN" | "CASH_OUT">("CASH_OUT");
  const [manualCategory, setManualCategory] = useState("Bahan Baku");

  // Numpad State
  const [numpadAmount, setNumpadAmount] = useState("");
  const [numpadNote, setNumpadNote] = useState("");
  const [selectedQuickNote, setSelectedQuickNote] = useState("");
  const quickNotes = [
    { label: "Bahan Baku", category: "Bahan Baku" },
    { label: "Es Batu Balok", category: "Bahan Baku" },
    { label: "Plastik & Sedotan", category: "Perlengkapan" },
    { label: "Bensin Ojek Grosir", category: "Transportasi" },
    { label: "Gas LPG Melon", category: "Operasional" },
    { label: "Retribusi Keamanan", category: "Keamanan & Kebersihan" },
    { label: "Uang Sampah Pasar", category: "Keamanan & Kebersihan" },
  ];

  // WhatsApp Simulation State
  const [waMessageInput, setWaMessageInput] = useState("");
  const [waChatMessages, setWaChatMessages] = useState<Array<{
    id: string;
    sender: "user" | "bot";
    text: string;
    timestamp: string;
    isTyping?: boolean;
  }>>([
    {
      id: "wa-welcome-1",
      sender: "bot",
      text: `*SELAMAT DATANG DI SIMULATOR WHATSAPP BOT PENCATATAN* 🤖📲\n\nKaryawan Anda di toko tidak perlu login aplikasi. Cukup kirim pesan teks detail transaksi belanja harian ke nomor server ini.\n\nContoh ketik laporan:\n👉 \`Kresek hitam besar 15rb\`\n👉 \`Beli minyak Bimoli 2L 35.000\`\n👉 \`Dapat uang tips meja 4 Rp10k\`\n\nSistem AI akan otomatis membaca, mengkategorikan, dan memasukkannya ke rekapitulasi harian! Coba ngetik sekarang di bawah.`,
      timestamp: new Date(Date.now() - 1000 * 60 * 15).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
    }
  ]);
  const [waSending, setWaSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Rekap Laci State
  const [laciInput, setLaciInput] = useState("");
  const [rekapLoading, setRekapLoading] = useState(false);
  const [latestRekapResult, setLatestRekapResult] = useState<CashierRekap | null>(null);

  // Edit / Complete Draft Modal state
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editDesc, setEditDesc] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editType, setEditType] = useState<"CASH_IN" | "CASH_OUT">("CASH_OUT");
  const [editCategory, setEditCategory] = useState("");
  const [editNotes, setEditNotes] = useState("");

  // Quick Home Widgets Config
  const [widgetsList, setWidgetsList] = useState<QuickWidget[]>([
    { id: "wid-1", label: "🚕 Parkir Pasar", amount: 2000, type: "CASH_OUT", category: "Transportasi" },
    { id: "wid-2", label: "🧹 Retribusi Sampah", amount: 3000, type: "CASH_OUT", category: "Keamanan & Kebersihan" },
    { id: "wid-3", label: "🧊 Es Batu Balok harian", amount: 7000, type: "CASH_OUT", category: "Bahan Baku" },
    { id: "wid-4", label: "🍚 Setoran Kas Laci 50rb", amount: 50000, type: "CASH_IN", category: "Modal Awal" },
    { id: "wid-5", label: "☕ Kopi Grosir Depot", amount: 12000, type: "CASH_OUT", category: "Operasional" },
  ]);
  const [showAddWidget, setShowAddWidget] = useState(false);
  const [newWidgetLabel, setNewWidgetLabel] = useState("");
  const [newWidgetAmount, setNewWidgetAmount] = useState("");
  const [newWidgetType, setNewWidgetType] = useState<"CASH_IN" | "CASH_OUT">("CASH_OUT");
  const [newWidgetCategory, setNewWidgetCategory] = useState("Operasional");

  // Fetch initial ledger data
  const loadLedgerData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/transactions");
      const data = await res.json();
      if (res.ok) {
        setTransactions(data.transactions);
        setRekaps(data.rekaps);
        setStartingCash(data.startingCash);
        setErrorMess(null);
      } else {
        setErrorMess("Gagal memuat data dari server.");
      }
    } catch (err) {
      setErrorMess("Koneksi gagal terhubung dengan backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLedgerData();
  }, []);

  // Scroll to bottom of WA screen when chats change
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [waChatMessages]);

  const handleResetData = async () => {
    if (confirm("Apakah Anda yakin ingin menyetel ulang data transaksi ke bawaan UMKM untuk demo?")) {
      try {
        setLoading(true);
        const res = await fetch("/api/transactions/reset", { method: "POST" });
        if (res.ok) {
          loadLedgerData();
          setLatestRekapResult(null);
          setWaChatMessages([
            {
              id: "wa-welcome-reset",
              sender: "bot",
              text: `*SISTEM DISETEL ULANG* ⚙️\n\nSemua data transaksi pusat telah dikembalikan ke kondisi demo harian. Coba ketik laporan pengeluaran kapan saja!`,
              timestamp: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
            }
          ]);
        }
      } catch (err) {
        alert("Gagal mereset data.");
      } finally {
        setLoading(false);
      }
    }
  };

  // 1. Submit transaction via Smart Input
  const handleSmartInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSmartInputText(e.target.value);
    // Cancel prior timer
    if (parseTimer) clearTimeout(parseTimer);
    setParsedPreview(null);
  };

  const executeSmartParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smartInputText.trim()) return;

    setSmartParsing(true);
    setParsedPreview(null);
    try {
      const res = await fetch("/api/transactions/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: smartInputText })
      });
      const data = await res.json();
      if (res.ok) {
        setParsedPreview({
          description: data.description,
          amount: data.amount,
          type: data.type,
          category: data.category,
          isFallback: data.isFallback
        });
      } else {
        alert("Gagal melakukan parsing teks.");
      }
    } catch (err) {
      alert("Error menghubungi server.");
    } finally {
      setSmartParsing(false);
    }
  };

  const confirmSmartTransaction = async () => {
    if (!parsedPreview) return;
    try {
      setLoading(true);
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: parsedPreview.description,
          amount: parsedPreview.amount,
          type: parsedPreview.type,
          category: parsedPreview.category,
          source: "smart_input"
        })
      });
      if (res.ok) {
        setSmartInputText("");
        setParsedPreview(null);
        loadLedgerData();
      } else {
        alert("Gagal mencatat transaksi.");
      }
    } catch (err) {
      alert("Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  };

  // 2. Submit transaction via manual form
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualDesc || !manualAmount) {
      alert("Lengkapi deskripsi dan nominal.");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: manualDesc,
          amount: Number(manualAmount),
          type: manualType,
          category: manualCategory,
          source: "manual"
        })
      });
      if (res.ok) {
        setManualDesc("");
        setManualAmount("");
        setShowManualForm(false);
        loadLedgerData();
      }
    } catch (err) {
      alert("Gagal.");
    } finally {
      setLoading(false);
    }
  };

  // 3. Delete transaction
  const handleDeleteTx = async (id: string) => {
    if (confirm("Hapus transaksi ini dari rekap?")) {
      try {
        setLoading(true);
        const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
        if (res.ok) {
          loadLedgerData();
        }
      } catch (err) {
        alert("Gagal menghapus.");
      } finally {
        setLoading(false);
      }
    }
  };

  // 4. Submit Numpad Draft Cashier
  const handleNumpadPress = (val: string) => {
    if (val === "⌫") {
      setNumpadAmount(prev => prev.slice(0, -1));
    } else if (val === "000") {
      setNumpadAmount(prev => prev + "000");
    } else {
      setNumpadAmount(prev => prev + val);
    }
  };

  const handleSaveNumpadDraft = async () => {
    const amt = parseInt(numpadAmount, 10);
    if (isNaN(amt) || amt <= 0) {
      alert("Masukkan nominal angka terlebih dahulu melalui numpad.");
      return;
    }

    const noteToSave = numpadNote.trim() || selectedQuickNote || "Draf Kasir Cepat";

    try {
      setLoading(true);
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: noteToSave,
          amount: amt,
          type: "CASH_OUT", // numpad defaults to rapid expenses
          category: selectedQuickNote ? (quickNotes.find(n => n.label === selectedQuickNote)?.category || "Operasional") : "Operasional",
          source: "numpad_draft",
          isDraft: true,
          notes: "Numpad draf cepat kasir kasir - lengkapi malam hari ketika senggang."
        })
      });

      if (res.ok) {
        setNumpadAmount("");
        setNumpadNote("");
        setSelectedQuickNote("");
        alert("📋 Draf kasir cepat tersimpan! Selesai dalam 1 detik. Lengkapi detail di tab Dasbor malam nanti.");
        loadLedgerData();
      }
    } catch (err) {
      alert("Gagal masuk pembukuan.");
    } finally {
      setLoading(false);
    }
  };

  // 5. WhatsApp Simulator Submit
  const handleSendWaMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waMessageInput.trim()) return;

    const userText = waMessageInput;
    const msgIdUser = `wa-usr-${Date.now()}`;
    const timestampString = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

    // 1. Add user message to state
    setWaChatMessages(prev => [
      ...prev,
      { id: msgIdUser, sender: "user", text: userText, timestamp: timestampString }
    ]);
    setWaMessageInput("");
    setWaSending(true);

    // 2. Add temporary typing response bubble
    const msgIdTyping = `wa-type-${Date.now()}`;
    setWaChatMessages(prev => [
      ...prev,
      { id: msgIdTyping, sender: "bot", text: "mengetik...", timestamp: timestampString, isTyping: true }
    ]);

    try {
      const res = await fetch("/api/whatsapp-simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userText })
      });
      const data = await res.json();
      
      // Remove typing bubble and append actual bot response
      setWaChatMessages(prev => prev.filter(m => m.id !== msgIdTyping));
      
      if (res.ok) {
        setWaChatMessages(prev => [
          ...prev,
          { id: `wa-bot-${Date.now()}`, sender: "bot", text: data.botReply, timestamp: timestampString }
        ]);
        loadLedgerData();
      } else {
        setWaChatMessages(prev => [
          ...prev,
          { id: `wa-bot-err-${Date.now()}`, sender: "bot", text: `⚠️ Sistem gagal parsing. Mohon format masukan Anda (contoh: "Kresek 15rb").`, timestamp: timestampString }
        ]);
      }
    } catch (err) {
      setWaChatMessages(prev => prev.filter(m => m.id !== msgIdTyping));
      setWaChatMessages(prev => [
        ...prev,
        { id: `wa-bot-err-${Date.now()}`, sender: "bot", text: `🔴 Koneksi terputus. Gagal mengirim pesan ke server.`, timestamp: timestampString }
      ]);
    } finally {
      setWaSending(false);
    }
  };

  // 6. Home Widget Quick Add Transaction
  const handleTriggerWidget = async (widget: QuickWidget) => {
    try {
      setLoading(true);
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: `[Widget] ${widget.label.replace(/[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD00-\uDFFF]/g, '').trim()}`,
          amount: widget.amount,
          type: widget.type,
          category: widget.category,
          source: "widget"
        })
      });
      if (res.ok) {
        alert(`⚡ Pintasan Instan: Berhasil mencatat ${widget.label} seharga Rp ${new Intl.NumberFormat("id-ID").format(widget.amount)}!`);
        loadLedgerData();
      }
    } catch (err) {
      alert("Error mencatat widget.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateWidget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWidgetLabel || !newWidgetAmount) return;

    const newW = {
      id: "wid-" + Date.now(),
      label: newWidgetLabel,
      amount: Number(newWidgetAmount),
      type: newWidgetType,
      category: newWidgetCategory
    };

    setWidgetsList(prev => [...prev, newW]);
    setNewWidgetLabel("");
    setNewWidgetAmount("");
    setShowAddWidget(false);
  };

  const handleDeleteWidget = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setWidgetsList(prev => prev.filter(w => w.id !== id));
  };

  // 7. Audit Laci & Auto-Rekap
  const handleRekapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fisik = parseInt(laciInput, 10);
    if (isNaN(fisik) || fisik < 0) {
      alert("Masukkan nominal uang fisik laci yang valid.");
      return;
    }

    setRekapLoading(true);
    setLatestRekapResult(null);

    try {
      const res = await fetch("/api/rekap-laci-kasir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ physicalCash: fisik })
      });
      const data = await res.json();
      if (res.ok) {
        setLatestRekapResult(data.rekap);
        setLaciInput("");
        loadLedgerData();
      } else {
        alert("Gagal memproses rekap.");
      }
    } catch (err) {
      alert("Error.");
    } finally {
      setRekapLoading(false);
    }
  };

  // 8. Edit / Complete draft modal handlers
  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setEditDesc(tx.description);
    setEditAmount(tx.amount.toString());
    setEditType(tx.type);
    setEditCategory(tx.category);
    setEditNotes(tx.notes || "");
  };

  const handleUpdateTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx) return;

    try {
      setLoading(true);
      const res = await fetch("/api/transactions/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingTx.id,
          description: editDesc,
          amount: Number(editAmount),
          type: editType,
          category: editCategory,
          isDraft: false, // Completing resolving draft
          notes: editNotes
        })
      });

      if (res.ok) {
        setEditingTx(null);
        loadLedgerData();
      }
    } catch (err) {
      alert("Gagal merubah.");
    } finally {
      setLoading(false);
    }
  };

  // Financial Stats Computations
  const computedDraftCount = transactions.filter(t => t.isDraft).length;
  
  // Real Balance calculation based on non-draft completed transactions
  let totalIncome = 0;
  let totalExpense = 0;
  transactions.forEach(t => {
    if (!t.isDraft) {
      if (t.type === "CASH_IN") totalIncome += t.amount;
      if (t.type === "CASH_OUT") totalExpense += t.amount;
    }
  });
  const bookBalance = totalIncome - totalExpense;

  // Render helpers
  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(val);
  };

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  // Suggested coin denominations for tomorrow (Reminder Uang Receh)
  const calculateRecehanRecommendation = () => {
    // Estimating standard change rules for cash registers
    // If expense is high, cashiers need smaller bills
    // Default recommendations based on today's transaction volume
    const transactionCount = transactions.length;
    let sepuluhRibu = 10;
    let limaRibu = 15;
    let duaRibu = 20;
    let seribuKoin = 25;

    if (transactionCount > 10) {
      sepuluhRibu = 15;
      limaRibu = 25;
      duaRibu = 40;
      seribuKoin = 50;
    }

    return [
      { nominal: "Rp 10.000", qty: sepuluhRibu, total: sepuluhRibu * 10000, desc: "Pecahan kembalian sedang pedagang harian" },
      { nominal: "Rp 5.000", qty: limaRibu, total: limaRibu * 5000, desc: "Sangat dibutuhkan saat penjualan ramai" },
      { nominal: "Rp 2.000", qty: duaRibu, total: duaRibu * 2000, desc: "Pecahan kasir krusial untuk kembalian es teh" },
      { nominal: "Rp 1.000 (Koin)", qty: seribuKoin, total: seribuKoin * 1000, desc: "Uang koin receh belanjaan bumbu" },
    ];
  };

  const categoriesColorMap: Record<string, string> = {
    "Bahan Baku": "bg-amber-100 text-amber-800 border-amber-200",
    "Perlengkapan": "bg-indigo-100 text-indigo-800 border-indigo-200",
    "Keamanan & Kebersihan": "bg-purple-100 text-purple-800 border-purple-200",
    "Sewa & Utilitas": "bg-blue-100 text-blue-800 border-blue-200",
    "Gaji Karyawan": "bg-rose-100 text-rose-800 border-rose-200",
    "Transportasi": "bg-cyan-100 text-cyan-800 border-cyan-200",
    "Operasional": "bg-emerald-100 text-emerald-800 border-emerald-200",
    "Pendapatan Penjualan": "bg-green-100 text-green-800 border-green-200",
    "Modal Awal": "bg-teal-100 text-teal-800 border-teal-200",
    "Lain-lain": "bg-slate-100 text-slate-800 border-slate-200",
  };

  const getSourceBadge = (source: string) => {
    switch (source) {
      case "smart_input": return { icon: <Sparkles className="w-3.5 h-3.5" />, label: "Smart AI", style: "bg-purple-50 text-purple-700 border-purple-100" };
      case "numpad_draft": return { icon: <Grid className="w-3.5 h-3.5" />, label: "Draft Numpad", style: "bg-orange-50 text-orange-700 border-orange-100" };
      case "widget": return { icon: <Smartphone className="w-3.5 h-3.5" />, label: "Short Widget", style: "bg-blue-50 text-blue-700 border-blue-100" };
      case "wa": return { icon: <MessageSquare className="w-3.5 h-3.5" />, label: "WA Bot", style: "bg-green-50 text-green-700 border-green-100" };
      default: return { icon: <History className="w-3.5 h-3.5" />, label: "Manual", style: "bg-slate-50 text-slate-600 border-slate-100" };
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-purple-100 selection:text-purple-900">
      
      {/* 1. TOP HEADER BRAND SECT */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-3.5 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-md">
              <span className="text-white text-xl font-bold">◎</span>
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
                DuitKita <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider">Smart AI</span>
              </h1>
              <p className="text-xs text-slate-500 font-medium">Mitra Solusi Keuangan Warung & Toko Harian</p>
            </div>
          </div>

          {/* Core Controls */}
          <div className="flex items-center gap-2">
            <button 
              id="btn-reload-data"
              onClick={loadLedgerData}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Segarkan
            </button>
            <button 
              id="btn-reset-ledger"
              onClick={handleResetData}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Reset Demo
            </button>
          </div>
        </div>
      </header>

      {/* 2. DYNAMIC CONTENT AREA */}
      <main className="max-w-7xl mx-auto px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT AREA: NAVIGATION TABS */}
          <div className="lg:col-span-3 flex flex-row lg:flex-col overflow-x-auto gap-2 p-1 bg-slate-200/50 lg:bg-transparent rounded-xl scrollbar-none">
            <button
              id="tab-dashboard"
              onClick={() => setActiveTab("dashboard")}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all shrink-0 w-full ${
                activeTab === "dashboard" 
                  ? "bg-white shadow-md text-purple-700 border-l-4 border-purple-600" 
                  : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-900"
              }`}
            >
              <Wallet className="w-4.5 h-4.5" />
              Dasbor Kasir & Arus Kas
            </button>

            <button
              id="tab-numpad"
              onClick={() => setActiveTab("numpad")}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all shrink-0 w-full ${
                activeTab === "numpad" 
                  ? "bg-white shadow-md text-purple-700 border-l-4 border-purple-600" 
                  : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-900"
              }`}
            >
              <Grid className="w-4.5 h-4.5" />
              ⌨️ Numpad Draf Cepat
              {computedDraftCount > 0 && (
                <span className="ml-auto bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">
                  {computedDraftCount}
                </span>
              )}
            </button>

            <button
              id="tab-wa-sim"
              onClick={() => setActiveTab("wa_sim")}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all shrink-0 w-full ${
                activeTab === "wa_sim" 
                  ? "bg-white shadow-md text-purple-700 border-l-4 border-purple-600" 
                  : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-900"
              }`}
            >
              <MessageSquare className="w-4.5 h-4.5" />
              💬 Simulasi Bot WA
            </button>

            <button
              id="tab-rekap"
              onClick={() => setActiveTab("rekap")}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all shrink-0 w-full ${
                activeTab === "rekap" 
                  ? "bg-white shadow-md text-purple-700 border-l-4 border-purple-600" 
                  : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-900"
              }`}
            >
              <Coins className="w-4.5 h-4.5" />
              🗄️ Rekap Laci Kasir
            </button>

            <button
              id="tab-widgets"
              onClick={() => setActiveTab("widgets")}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all shrink-0 w-full ${
                activeTab === "widgets" 
                  ? "bg-white shadow-md text-purple-700 border-l-4 border-purple-600" 
                  : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-900"
              }`}
            >
              <Smartphone className="w-4.5 h-4.5" />
              📱 Widget Shortcuts
            </button>

            <div className="my-2 border-t border-slate-200 hidden lg:block" />

            <button
              id="tab-python-dev"
              onClick={() => setActiveTab("python_dev")}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all shrink-0 w-full ${
                activeTab === "python_dev" 
                  ? "bg-indigo-50 border-l-4 border-indigo-600 text-indigo-800" 
                  : "text-indigo-600 hover:bg-indigo-50/50"
              }`}
            >
              <FileCode className="w-4.5 h-4.5" />
              🐍 Template Python (BWAI)
            </button>
          </div>

          {/* MAIN CONTENT AREA */}
          <div className="lg:col-span-9 bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-sm overflow-hidden">
            
            {/* ERROR CARD IF BACKEND IS DOWN */}
            {errorMess && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold">Gagal tersambung dengan server lokal</p>
                  <p className="text-slate-600 text-xs mt-1">{errorMess}. Silakan gunakan tombol refresh atau reload server.</p>
                </div>
              </div>
            )}

            {/* TAB CONTENT: 1. DASHBOARD CARD */}
            {activeTab === "dashboard" && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                
                {/* 1.1 LEDGER TOTAL SUMMARY BANNER */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Total Cash In CARDS */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 relative overflow-hidden">
                    <div className="absolute right-3 top-3 w-8 h-8 rounded-full bg-green-50 flex items-center justify-center text-green-600">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Uang Masuk (Hari Ini)</p>
                    <p className="text-2xl font-black text-slate-900 mt-1.5">{formatRupiah(totalIncome)}</p>
                    <p className="text-[10px] text-green-600 font-semibold mt-1">Disiplin tercatat di warung</p>
                  </div>

                  {/* Total Cash Out CARDS */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 relative overflow-hidden">
                    <div className="absolute right-3 top-3 w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center text-rose-600">
                      <TrendingDown className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Uang Keluar (Belanja)</p>
                    <p className="text-2xl font-black text-slate-900 mt-1.5">{formatRupiah(totalExpense)}</p>
                    {computedDraftCount > 0 ? (
                      <p className="text-[10px] text-amber-600 font-bold mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-amber-500 animate-pulse" />
                        Ada {computedDraftCount} draf belum lengkap
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-400 font-medium mt-1">Semua pengeluaran lengkap</p>
                    )}
                  </div>

                  {/* Estimated Cash Drawer Balance CARD */}
                  <div className="bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-100 rounded-2xl p-4 relative overflow-hidden">
                    <div className="absolute right-3 top-3 w-8 h-8 rounded-full bg-purple-500 text-white flex items-center justify-center shadow-md">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-bold text-purple-700 uppercase tracking-wider">Estimasi Kas Laci Saat Ini</p>
                    <p className="text-2xl font-black text-purple-900 mt-1.5">{formatRupiah(bookBalance)}</p>
                    <p className="text-[10px] text-slate-600 font-bold mt-1">
                      Modal laci awal: {formatRupiah(startingCash)}
                    </p>
                  </div>
                </div>

                {/* 1.2 THE INTUITIVE SMART CHATBAR INPUT */}
                <div className="bg-gradient-to-tr from-slate-900 via-slate-800 to-indigo-950 p-5 rounded-2xl text-white shadow-lg relative overflow-hidden">
                  <div className="absolute right-0 bottom-0 opacity-10 blur-xl w-60 h-60 bg-purple-500 rounded-full"></div>
                  
                  <div className="flex items-center gap-2.5 mb-3">
                    <span className="p-1 rounded-md bg-purple-500/20 text-purple-300">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <h3 className="font-extrabold text-base tracking-tight text-white">✨ Smart Input Satu Baris (Generative AI)</h3>
                  </div>
                  
                  <p className="text-xs text-slate-300 leading-relaxed mb-4">
                    Pedagang pusing atau kasir sibuk? Cukup ketik alami tanpa milih kategori rumit akuntansi. Contoh: <strong className="text-purple-300">"Sapu ijo warung 25.000"</strong> atau <strong className="text-purple-300">"Omset laci siang 300rb"</strong>.
                  </p>

                  <form onSubmit={executeSmartParse} className="relative">
                    <input
                      type="text"
                      className="w-full bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all pr-32 font-medium"
                      placeholder="Ketik pengeluaran atau pemasukan disini..."
                      value={smartInputText}
                      onChange={handleSmartInputChange}
                    />
                    <div className="absolute right-2 top-1.5 flex items-center gap-1.5">
                      <button
                        type="submit"
                        disabled={smartParsing || !smartInputText.trim()}
                        className="bg-purple-600 hover:bg-purple-500 active:scale-95 disabled:bg-slate-700 disabled:scale-100 disabled:text-slate-400 px-4 py-1.5 rounded-lg text-xs font-extrabold text-white transition-all flex items-center gap-1.5 shadow"
                      >
                        {smartParsing ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            Membaca...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5 text-purple-200" />
                            Analisis AI
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  {/* PARSED PREVIEW DRAWER FEEDBACK */}
                  <AnimatePresence>
                    {parsedPreview && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-4 pt-4 border-t border-slate-700/80 space-y-3"
                      >
                        <div className="bg-slate-900/60 p-4 rounded-xl border border-purple-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div>
                            <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700 inline-block font-mono text-purple-300 font-bold mb-1.5">
                              {parsedPreview.isFallback ? "🤖 Estimasi Lokal (Fallback Heuristics)" : "✨ Hasil Parsing Gemini-3.5-Flash"}
                            </span>
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-extrabold text-white">{parsedPreview.description}</h4>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider ${
                                parsedPreview.type === "CASH_IN" ? "bg-green-500/20 text-green-300" : "bg-rose-500/20 text-rose-300"
                              }`}>
                                {parsedPreview.type === "CASH_IN" ? "PEMASUKAN" : "PENGELUARAN"}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-1">
                              Kategori: <strong className="text-slate-200">{parsedPreview.category}</strong>
                            </p>
                          </div>

                          <div className="flex sm:flex-col items-start sm:items-end justify-between gap-2 border-t sm:border-t-0 border-slate-800 pt-2 sm:pt-0">
                            <div>
                              <p className="text-xs text-slate-400">Nominal Uang</p>
                              <p className="text-lg font-black text-purple-300">{formatRupiah(parsedPreview.amount)}</p>
                            </div>
                            <div className="flex gap-2 w-full sm:w-auto">
                              <button
                                type="button"
                                onClick={() => setParsedPreview(null)}
                                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition-colors"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                onClick={confirmSmartTransaction}
                                className="px-3.5 py-1.5 rounded-lg bg-green-600 hover:bg-green-500 font-extrabold text-xs text-white transition-all shadow-md flex items-center gap-1.5"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Catat Sekarang
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 1.3 ARUS KAS LEDGER TABLE & SEARCH */}
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                        📋 Buku Kasir Warung
                        <span className="text-xs bg-slate-100 text-slate-500 font-medium px-2 py-0.5 rounded-full">
                          {transactions.length} baris pencatatan
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500">Rincian data aliran masuk dan keluar laci toko Anda harian.</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        id="btn-add-manual"
                        onClick={() => setShowManualForm(!showManualForm)}
                        className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 active:scale-95 px-3 py-2 rounded-xl text-xs font-extrabold text-white transition-all"
                      >
                        <Plus className="w-4 h-4" />
                        Transaksi Manual
                      </button>
                    </div>
                  </div>

                  {/* OPTIONAL MANUAL TRANSACTION ENTRY FORM */}
                  <AnimatePresence>
                    {showManualForm && (
                      <motion.form
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        onSubmit={handleManualSubmit}
                        className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-bold text-slate-500 mb-1">Rincian Item (Deskripsi)</label>
                            <input
                              type="text"
                              required
                              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                              placeholder="Beli gas elpiji/jualan gorengan"
                              value={manualDesc}
                              onChange={e => setManualDesc(e.target.value)}
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 mb-1">Nominal (Rupiah)</label>
                            <input
                              type="number"
                              required
                              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-purple-500 outline-none font-semibold"
                              placeholder="15000"
                              value={manualAmount}
                              onChange={e => setManualAmount(e.target.value)}
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 mb-1">Kategori</label>
                            <select
                              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-purple-500 outline-none font-semibold"
                              value={manualCategory}
                              onChange={e => setManualCategory(e.target.value)}
                            >
                              <option value="Bahan Baku">Bahan Baku</option>
                              <option value="Perlengkapan">Perlengkapan</option>
                              <option value="Keamanan & Kebersihan">Keamanan & Kebersihan</option>
                              <option value="Sewa & Utilitas">Sewa & Utilitas</option>
                              <option value="Gaji Karyawan">Gaji Karyawan</option>
                              <option value="Transportasi">Transportasi</option>
                              <option value="Operasional">Operasional</option>
                              <option value="Pendapatan Penjualan">Pendapatan Penjualan</option>
                              <option value="Modal Awal">Modal Awal</option>
                              <option value="Lain-lain">Lain-lain</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/50">
                          <div className="flex gap-4">
                            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 cursor-pointer">
                              <input
                                type="radio"
                                name="manualType"
                                checked={manualType === "CASH_OUT"}
                                onChange={() => setManualType("CASH_OUT")}
                                className="text-purple-600 focus:ring-purple-500"
                              />
                              Pengeluaran 📉
                            </label>
                            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 cursor-pointer">
                              <input
                                type="radio"
                                name="manualType"
                                checked={manualType === "CASH_IN"}
                                onChange={() => setManualType("CASH_IN")}
                                className="text-purple-600 focus:ring-purple-500"
                              />
                              Pemasukan 📈
                            </label>
                          </div>

                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setShowManualForm(false)}
                              className="px-3 py-1 bg-slate-200 hover:bg-slate-300 text-[11px] font-bold text-slate-700 rounded-lg"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              className="px-4.5 py-1 bg-purple-600 hover:bg-purple-500 text-[11px] font-extrabold text-white rounded-lg"
                            >
                              Simpan
                            </button>
                          </div>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>

                  {/* TRANSACTIONS LISTING CARDS (Responsive design) */}
                  <div className="border border-slate-200/80 rounded-2xl overflow-hidden bg-white">
                    {loading && transactions.length === 0 ? (
                      <div className="py-20 flex flex-col items-center justify-center gap-3">
                        <RefreshCw className="w-8 h-8 text-purple-600 animate-spin" />
                        <p className="text-sm font-semibold text-slate-500">Menghubungi pembukuan...</p>
                      </div>
                    ) : transactions.length === 0 ? (
                      <div className="py-16 flex flex-col items-center justify-center gap-2 text-center px-4">
                        <Wallet className="w-12 h-12 text-slate-300" />
                        <h4 className="font-bold text-slate-700">Belum ada transaksi kas hari ini</h4>
                        <p className="text-xs text-slate-400 max-w-sm">Gunakan input cerdas di atas atau pintasan widget untuk memasukkan transaksi belanja toko Anda.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
                        {/* Sort by newest first */}
                        {[...transactions].sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map((tx) => {
                          const src = getSourceBadge(tx.source);
                          return (
                            <div 
                              key={tx.id} 
                              className={`p-4 flex items-center justify-between gap-4 transition-colors ${
                                tx.isDraft ? "bg-orange-50/70 hover:bg-orange-50/90" : "hover:bg-slate-50"
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  {tx.isDraft && (
                                    <span className="bg-orange-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider animate-pulse flex items-center gap-1">
                                      <AlertTriangle className="w-2.5 h-2.5" />
                                      Draf Cepat
                                    </span>
                                  )}
                                  <h4 className="text-sm font-extrabold text-slate-950 truncate">{tx.description}</h4>
                                  <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${categoriesColorMap[tx.category] || "bg-slate-100 text-slate-800"}`}>
                                    {tx.category}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 text-[10px] text-slate-500 font-medium font-mono">
                                  <span>{formatDate(tx.timestamp)}</span>
                                  <span>•</span>
                                  <span className={`flex items-center gap-1 border px-1.5 py-0.5 rounded text-[10px] ${src.style}`}>
                                    {src.icon}
                                    {src.label}
                                  </span>
                                  {tx.notes && <span className="text-slate-400 truncate italic">({tx.notes})</span>}
                                </div>
                              </div>

                              <div className="flex items-center gap-4 shrink-0">
                                <div className="text-right">
                                  <p className={`text-base font-black ${
                                    tx.type === "CASH_IN" ? "text-green-600" : "text-rose-600"
                                  }`}>
                                    {tx.type === "CASH_IN" ? "+" : "-"}{formatRupiah(tx.amount)}
                                  </p>
                                  {tx.isDraft && (
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(tx)}
                                      className="text-[10px] text-purple-700 hover:text-purple-600 font-bold underline cursor-pointer"
                                    >
                                      Lengkapi Detail
                                    </button>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleDeleteTx(tx.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                  title="Hapus"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

              </motion.div>
            )}

            {/* TAB CONTENT: 2. QUICK DRAFT NUMPAD */}
            {activeTab === "numpad" && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-2xl mx-auto space-y-6"
              >
                <div>
                  <h3 className="font-black text-xl text-slate-950 flex items-center gap-2">
                    ⌨️ Numpad Kasir Cepat (Draft Layar Bersih)
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed mt-1">
                    Saat antrean pembeli sedang panjang/kasir sibuk, ketik nominal harga keluar secepat kilat harian sebagai draf. Karyawan Anda tidak perlu pusing kategori, bisa dilengkapi detail belanjanya nanti malam saat warung sepi.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-slate-50 p-5 rounded-2xl border border-slate-200">
                  {/* NUMPAD LEFT DISPALY & AUXILIARY OPTIONS */}
                  <div className="md:col-span-5 flex flex-col justify-between gap-4">
                    <div className="space-y-4">
                      {/* Interactive Display Screen */}
                      <div className="bg-slate-900 text-green-400 font-mono p-4 rounded-xl shadow-inner text-right border-2 border-slate-800 relative overflow-hidden">
                        <div className="absolute left-3 top-2 text-[9px] text-slate-500 font-sans font-bold uppercase tracking-wider">Nominal Belanjaan</div>
                        <div className="text-3xl font-black mt-2">
                          {numpadAmount ? formatRupiah(parseInt(numpadAmount, 10)) : "Rp 0"}
                        </div>
                      </div>

                      {/* Cashier Quick Notes & Categories shortcuts */}
                      <div className="space-y-2">
                        <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-tight block">Tandai Keperluan Cepat (Opsional)</label>
                        <div className="flex flex-wrap gap-1.5">
                          {quickNotes.map((note) => (
                            <button
                              key={note.label}
                              type="button"
                              onClick={() => {
                                setSelectedQuickNote(note.label);
                                setNumpadNote(note.label);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border ${
                                selectedQuickNote === note.label
                                  ? "bg-purple-600 text-white border-purple-500"
                                  : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200"
                              }`}
                            >
                              {note.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* TextInput draft note */}
                      <div>
                        <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-tight block">Pesan Keterangan Khusus</label>
                        <input
                          type="text"
                          className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-purple-500 outline-none mt-1 font-semibold"
                          placeholder="cth: Minyak Bimoli / Gas bocor..."
                          value={numpadNote}
                          onChange={e => {
                            setNumpadNote(e.target.value);
                            setSelectedQuickNote(""); // reset button select
                          }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveNumpadDraft}
                      disabled={!numpadAmount || numpadAmount === "0"}
                      className="w-full py-3 bg-orange-600 hover:bg-orange-500 active:scale-95 disabled:bg-slate-300 disabled:scale-100 text-white font-extrabold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-orange-200" />
                      Simpan Draf Pengeluaran
                    </button>
                  </div>

                  {/* NUMPAD BUTTON INTERACTIVE GRID */}
                  <div className="md:col-span-7 bg-white p-3 rounded-xl border border-slate-200 shadow-sm grid grid-cols-3 gap-2 select-none">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "⌫"].map((btn) => (
                      <button
                        key={btn}
                        type="button"
                        onClick={() => handleNumpadPress(btn)}
                        className={`py-4 rounded-xl text-lg font-black transition-all ${
                          btn === "⌫"
                            ? "bg-rose-50 text-rose-600 hover:bg-rose-100 active:scale-95"
                            : btn === "000"
                            ? "bg-purple-50 text-purple-700 hover:bg-purple-100 active:scale-95"
                            : "bg-slate-50 text-slate-800 hover:bg-slate-100 active:scale-95"
                        }`}
                      >
                        {btn}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB CONTENT: 3. INTEGRASI WHATSAPP CHAT BOT SIMULATOR */}
            {activeTab === "wa_sim" && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="font-black text-xl text-slate-900 flex items-center gap-2">
                    💬 Integrasi WA Bot Pencatatan Kasir (Uji Coba Live)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Karyawan tidak standby di toko atau tidak ingin mengunduh aplikasi di HP pribadi? Mereka cukup melaporkan pengeluaran lewat chat WhatsApp ke bot langsung! Pembukuan pusat langsung ter-update harian otomatis.
                  </p>
                </div>

                {/* WHATSAPP PHONE FRAME CONTAINER */}
                <div className="max-w-md mx-auto aspect-[9/16] max-h-[640px] border-[6px] border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl relative flex flex-col bg-slate-900">
                  {/* Phone camera sensor notch */}
                  <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-32 h-4.5 bg-slate-800 rounded-full z-30"></div>

                  {/* Whatsapp Header Bar */}
                  <div className="bg-[#075e54] text-white pt-7 pb-3 px-4 flex items-center justify-between shadow-md shrink-0">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shadow">
                        🤖
                      </div>
                      <div>
                        <div className="font-bold text-sm flex items-center gap-1.5">
                          Cashbot Pembukuan
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                        </div>
                        <div className="text-[10px] text-green-200">Online • Karyawan Bot Lapor</div>
                      </div>
                    </div>

                    <div className="text-[11px] font-bold bg-[#128c7e] px-2 py-0.5 rounded text-emerald-100 border border-emerald-600">
                      Aktif 24 Jam
                    </div>
                  </div>

                  {/* WhatsApp Chat Logs Wallpaper Background */}
                  <div className="flex-1 overflow-y-auto p-3 space-y-3 whatsapp-bg relative flex flex-col justify-end">
                    
                    {waChatMessages.map((msg) => (
                      <div 
                        key={msg.id}
                        className={`flex flex-col max-w-[85%] rounded-xl px-3 py-2 text-xs relative shadow-sm ${
                          msg.sender === "user"
                            ? "bg-[#dcf8c6] text-slate-800 self-end rounded-tr-none" 
                            : "bg-white text-slate-800 self-start rounded-tl-none border border-slate-200"
                        }`}
                      >
                        {msg.isTyping ? (
                          <div className="flex items-center gap-1.5 text-slate-400 italic">
                            <RefreshCw className="w-3 h-3 animate-spin text-emerald-600" />
                            sedang menganalisis teks laporan...
                          </div>
                        ) : (
                          <p className="whitespace-pre-line leading-relaxed font-medium">{msg.text}</p>
                        )}
                        <span className="text-[8px] text-slate-400 text-right block mt-1 font-mono">{msg.timestamp}</span>
                      </div>
                    ))}
                    
                    <div ref={chatEndRef} />
                  </div>

                  {/* Whatsapp Message Input Drawer */}
                  <form onSubmit={handleSendWaMessage} className="p-2.5 bg-[#f0f0f0] border-t border-slate-200/80 flex items-center gap-2 shrink-0">
                    <input
                      type="text"
                      className="flex-1 bg-white border border-slate-300 rounded-full px-4 py-2 text-xs focus:ring-1 focus:ring-emerald-500 outline-none text-slate-800 font-medium placeholder:text-slate-400"
                      placeholder="Contoh: 'Bayar listrik 45rb'"
                      value={waMessageInput}
                      onChange={e => setWaMessageInput(e.target.value)}
                      disabled={waSending}
                    />
                    <button
                      type="submit"
                      disabled={waSending || !waMessageInput.trim()}
                      className="w-8.5 h-8.5 bg-[#075e54] hover:bg-[#128c7e] active:scale-95 disabled:bg-slate-300 disabled:scale-100 flex items-center justify-center text-white rounded-full transition-all shrink-0"
                    >
                      <Send className="w-3.5 h-3.5 fill-current" />
                    </button>
                  </form>
                </div>
              </motion.div>
            )}

            {/* TAB CONTENT: 4. AUTO-REKAP LACI KASIR */}
            {activeTab === "rekap" && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="font-extrabold text-xl text-slate-900 flex items-center gap-2">
                    🗄️ Sinkronisasi & Auto-Rekap Laci Kasir (Jam Tutup Warung)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Cukup masukkan sisa total uang fisik yang dihitung manual di dalam laci kasir saat jam toko mau tutup. AI akan menghitung selisih pembukuan dan memvalidasi potensi kebocoran uang/nota yang hilang.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                  {/* Left input card */}
                  <div className="md:col-span-5 space-y-4">
                    <form onSubmit={handleRekapSubmit} className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-2">Paling lambat isi saat tutup toko harian:</label>
                        <div className="relative">
                          <span className="absolute left-3 top-3.5 text-xs font-black text-slate-500">Rp</span>
                          <input
                            type="number"
                            required
                            className="w-full bg-white border-2 border-slate-200 rounded-xl pl-9 pr-4 py-3 text-base font-black focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                            placeholder="cth: 350000"
                            value={laciInput}
                            onChange={e => setLaciInput(e.target.value)}
                          />
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1.5 italic">Harap hitung semua lembaran kertas & koin receh di dalam kaleng/laci.</p>
                      </div>

                      <div className="bg-white/80 p-3 rounded-lg border border-slate-100 text-[10px] text-slate-500 space-y-1">
                        <div className="flex justify-between font-medium">
                          <span>Setoran Modal Awal:</span>
                          <span className="font-bold">{formatRupiah(startingCash)}</span>
                        </div>
                        <div className="flex justify-between font-medium">
                          <span>Estimasi Komputer:</span>
                          <span className="font-black text-purple-700">{formatRupiah(bookBalance)}</span>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={rekapLoading || !laciInput}
                        className="w-full py-3 bg-purple-700 hover:bg-purple-600 active:scale-95 disabled:bg-slate-200 disabled:text-slate-400 font-extrabold text-sm text-white rounded-xl transition-all shadow flex items-center justify-center gap-2"
                      >
                        {rekapLoading ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            Menganalisis Aliran Kas...
                          </>
                        ) : (
                          <>
                            <Calculator className="w-4 h-4" />
                            Sinkronisasi & Hitung Selisih
                          </>
                        )}
                      </button>
                    </form>

                    {/* Denominations (Reminder Uang Receh) */}
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                      <div className="flex items-center gap-2">
                        <Coins className="w-4 h-4 text-amber-500" />
                        <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-tight">💡 Reminder Pecahan Receh Esok Pagi</h4>
                      </div>
                      <p className="text-[10px] text-slate-500">Estimasi anjuran penukaran pecahan uang kembalian untuk laci kasir agar tidak buru-buru ke minimarket esok:</p>
                      
                      <div className="space-y-1.5">
                        {calculateRecehanRecommendation().map((rec) => (
                          <div key={rec.nominal} className="bg-white p-2.5 rounded-lg border border-slate-100 flex items-center justify-between text-xs">
                            <div>
                              <p className="font-black text-slate-800">{rec.nominal}</p>
                              <p className="text-[9px] text-slate-400 font-medium">{rec.desc}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-slate-900">x {rec.qty} lembar</p>
                              <p className="text-[10px] text-slate-400 font-bold">Total: {formatRupiah(rec.total)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right analysis feedback */}
                  <div className="md:col-span-7 space-y-4">
                    {latestRekapResult ? (
                      <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-5 space-y-4 shadow-lg">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                          <h4 className="font-extrabold text-sm text-slate-300">Hasil Audit Kas Manual</h4>
                          <span className="text-[10px] font-mono text-slate-400">{formatDate(latestRekapResult.timestamp)}</span>
                        </div>

                        <div className="grid grid-cols-3 gap-3 text-center">
                          <div className="bg-slate-800/60 p-3 rounded-lg">
                            <p className="text-[10px] text-slate-400 font-bold uppercase">Estimasi Sistem</p>
                            <p className="text-base font-black text-slate-100 mt-1">{formatRupiah(latestRekapResult.expectedCash)}</p>
                          </div>
                          <div className="bg-slate-800/60 p-3 rounded-lg">
                            <p className="text-[10px] text-slate-400 font-bold uppercase">Uang Fisik Kasir</p>
                            <p className="text-base font-black text-slate-100 mt-1">{formatRupiah(latestRekapResult.physicalCash)}</p>
                          </div>
                          <div className="bg-slate-800/60 p-3 rounded-lg border border-slate-700">
                            <p className="text-[10px] text-slate-400 font-bold uppercase">Discrepancy / Selisih</p>
                            <p className={`text-base font-black mt-1 ${
                              latestRekapResult.difference === 0 
                                ? "text-green-400" 
                                : latestRekapResult.difference > 0 
                                ? "text-blue-400" 
                                : "text-rose-400"
                            }`}>
                              {latestRekapResult.difference > 0 ? "+" : ""}{formatRupiah(latestRekapResult.difference)}
                            </p>
                          </div>
                        </div>

                        {/* Advisor Speak Speech Bubble */}
                        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 relative mt-4">
                          <div className="absolute -top-1.5 left-6 w-3 h-3 bg-slate-800 rotate-45 border-l border-t border-slate-700"></div>
                          <div className="flex items-center gap-2 mb-2 text-purple-300">
                            <Sparkles className="w-4 h-4 text-purple-400" />
                            <span className="text-xs font-black uppercase tracking-wider">Analisis Cerdas Advisor AI</span>
                          </div>
                          <p className="text-xs text-slate-200 leading-relaxed font-medium">
                            {latestRekapResult.analysis}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="border border-dashed border-slate-200 rounded-2xl h-full flex flex-col items-center justify-center p-12 text-center text-slate-400 gap-3">
                        <Calculator className="w-10 h-10 text-slate-300" />
                        <h4 className="font-bold text-slate-700 text-sm">Menunggu Sinkronisasi Kas</h4>
                        <p className="text-xs max-w-sm">Masukkan sisa kas fisik di samping kiri untuk mengaudit laci kasir secara langsung.</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB CONTENT: 5. WIDGET SHORTCUT HOMESCREEN DEMO */}
            {activeTab === "widgets" && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h3 className="font-extrabold text-xl text-slate-900 flex items-center gap-2">
                      📱 Widget Homescreen Pintasan (Satu-Klik)
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Membantu pedagang pasar/kaki lima mencatat biaya retribusi keamanan harian, es batu, parkir ojek grosir harian cuma satu ketukan di homescreen HP tanpa repot buka-buka menu lagi.
                    </p>
                  </div>

                  <button
                    onClick={() => setShowAddWidget(!showAddWidget)}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold"
                  >
                    Tambah Pintasan Baru
                  </button>
                </div>

                {/* ADD WIDGET MINI FORM */}
                <AnimatePresence>
                  {showAddWidget && (
                    <motion.form
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleCreateWidget}
                      className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-3"
                    >
                      <h4 className="text-xs font-bold text-slate-700">Buat Pintasan Kasir Cepat Baru</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div className="sm:col-span-2">
                          <label className="text-[10px] text-slate-500 font-bold block mb-1">Label Pintasan (cth: Retribusi Pasar)</label>
                          <input
                            type="text"
                            required
                            className="bg-white border text-xs p-2 rounded-lg w-full outline-none"
                            placeholder="🚕 Biaya Parkir"
                            value={newWidgetLabel}
                            onChange={e => setNewWidgetLabel(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-500 font-bold block mb-1">Nominal (Rupiah)</label>
                          <input
                            type="number"
                            required
                            className="bg-white border text-xs p-2 rounded-lg w-full font-bold outline-none"
                            placeholder="5000"
                            value={newWidgetAmount}
                            onChange={e => setNewWidgetAmount(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-500 font-bold block mb-1">Kategori</label>
                          <select
                            className="bg-white border text-xs p-2 rounded-lg w-full outline-none"
                            value={newWidgetCategory}
                            onChange={e => setNewWidgetCategory(e.target.value)}
                          >
                            <option value="Bahan Baku">Bahan Baku</option>
                            <option value="Perlengkapan">Perlengkapan</option>
                            <option value="Keamanan & Kebersihan">Keamanan & Kebersihan</option>
                            <option value="Transportasi">Transportasi</option>
                            <option value="Operasional">Operasional</option>
                            <option value="Pendapatan Penjualan">Pendapatan Penjualan</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-between items-center pt-2">
                        <div className="flex gap-4">
                          <label className="flex items-center gap-1 text-xs text-slate-600 font-semibold">
                            <input
                              type="radio"
                              name="newwidgettype"
                              checked={newWidgetType === "CASH_OUT"}
                              onChange={() => setNewWidgetType("CASH_OUT")}
                            />
                            Pengeluaran
                          </label>
                          <label className="flex items-center gap-1 text-xs text-slate-600 font-semibold">
                            <input
                              type="radio"
                              name="newwidgettype"
                              checked={newWidgetType === "CASH_IN"}
                              onChange={() => setNewWidgetType("CASH_IN")}
                            />
                            Pemasukan
                          </label>
                        </div>

                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setShowAddWidget(false)}
                            className="bg-slate-200 text-slate-700 text-xs px-3 py-1.5 rounded-lg"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            className="bg-purple-600 text-white text-xs px-4 py-1.5 rounded-lg font-bold"
                          >
                            Buat Pintasan
                          </button>
                        </div>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                {/* THE MOCK PHONE WITH EMBEDDED HOMESCREEN WIDGETS DISPLAY */}
                <div className="bg-slate-100 p-8 rounded-2xl border border-slate-200 flex flex-col items-center justify-center">
                  <div className="max-w-md w-full bg-[#1e293b] rounded-[2.5rem] border-[8px] border-slate-800 shadow-xl overflow-hidden aspect-[9/16] relative p-5 flex flex-col justify-between">
                    {/* Speaker notch */}
                    <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-28 h-4 bg-slate-800 rounded-full z-20"></div>

                    {/* Top status icons mockup */}
                    <div className="flex justify-between items-center text-slate-400 text-[10px] select-none">
                      <p className="font-bold">06:40 PM</p>
                      <div className="flex items-center gap-1">
                        <span>📶 4G</span>
                        <span>🔋 85%</span>
                      </div>
                    </div>

                    {/* Main Homescreen Display */}
                    <div className="my-auto space-y-4 text-white">
                      
                      {/* Active homescreen widgets box */}
                      <div className="bg-slate-900/80 backdrop-blur-md p-4 rounded-2xl border border-slate-700/60 shadow-lg space-y-3">
                        <div className="flex justify-between items-center border-b border-slate-800 pb-1.5">
                          <p className="text-[10px] text-purple-300 font-bold uppercase tracking-wider flex items-center gap-1">
                            <Smartphone className="w-3 h-3" />
                            Pintasan Kasir Cepat
                          </p>
                          <span className="text-[8px] text-slate-500">Tap 1 Kali untuk Catat</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {widgetsList.map((widget) => (
                            <button
                              key={widget.id}
                              type="button"
                              onClick={() => handleTriggerWidget(widget)}
                              className="group bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-xl p-2.5 text-left transition-all active:scale-95 flex flex-col justify-between h-20 shadow-sm relative"
                            >
                              <p className="text-xs font-extrabold text-slate-200 leading-tight group-hover:text-white">{widget.label}</p>
                              <div>
                                <p className={`text-xs font-black ${widget.type === "CASH_IN" ? "text-green-400" : "text-rose-400"}`}>
                                  {formatRupiah(widget.amount)}
                                </p>
                                <span className="text-[8px] text-slate-500 block font-mono">{widget.category}</span>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => handleDeleteWidget(widget.id, e)}
                                className="absolute right-1 bottom-1 p-1 text-slate-600 hover:text-red-400 rounded transition-colors opacity-0 group-hover:opacity-100"
                                title="Hapus shortcut"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Mock other launcher elements harian */}
                      <div className="grid grid-cols-4 gap-3 text-center text-[10px] text-slate-400 select-none pt-4 border-t border-slate-800/40">
                        <div>
                          <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center mx-auto text-sm">📞</div>
                          <span className="text-[9px] mt-1 block">Telepon</span>
                        </div>
                        <div>
                          <div className="w-10 h-10 rounded-xl bg-green-500 text-white flex items-center justify-center mx-auto text-sm">💬</div>
                          <span className="text-[9px] mt-1 block">WhatsApp</span>
                        </div>
                        <div>
                          <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center mx-auto text-sm">🏛️</div>
                          <span className="text-[9px] mt-1 block font-bold text-slate-300">CatatKas</span>
                        </div>
                        <div>
                          <div className="w-10 h-10 rounded-xl bg-slate-700 text-white flex items-center justify-center mx-auto text-sm">⚙️</div>
                          <span className="text-[9px] mt-1 block">Setelan</span>
                        </div>
                      </div>

                    </div>

                    {/* Home Indicator line */}
                    <div className="w-32 h-1 bg-slate-700 rounded-full mx-auto my-1"></div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB CONTENT: 6. DEVELOPER EXPORT PYTHON (STREAMLIT + FLASK) */}
            {activeTab === "python_dev" && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6 text-slate-800"
              >
                <div>
                  <h3 className="font-extrabold text-xl text-indigo-950 flex items-center gap-2">
                    🐍 Developer Resources: Python Tech-Stack (Streamlit + Flask)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Sesuai permintaan Anda untuk memprogram menggunakan Python, Streamlit, dan Flask, berikut adalah dokumen kode biner, arsitektur, dan rancangan kode lengkap yang kompatibel sebagai rujukan materi <strong className="text-indigo-600">"Materi-BWAI-GDGUINJKT"</strong>.
                  </p>
                </div>

                <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl text-xs space-y-2 text-indigo-900">
                  <p className="font-extrabold flex items-center gap-1.5 text-sm">
                    <BookOpen className="w-4 h-4" />
                    Panduan Pembelajaran Workshop Web AI GDG Jakarta
                  </p>
                  <p className="leading-relaxed">
                    Aplikasi dalam hosting container aktif ini menggunakan **React (Vite) + Express (NodeJS)** untuk rendering real-time dengan latency instan di editor browser. Anda bisa menyalin file source Python di bawah ini untuk dijalankan secara mandiri pada folder laptop lokal dengan struktur berikut:
                  </p>
                  <pre className="font-mono text-[10px] bg-slate-900 text-green-300 p-3 rounded-lg leading-tight">
{`Materi-BWAI-GDGUINJKT/
├── server.py             # Flask API Server & @google-genai integration
├── app.py                # Streamlit UI Dashboard & input forms
├── requirements.txt      # Python library dependencies
└── README.md             # How to run locally`}
                  </pre>
                </div>

                {/* ACCORDION OR TABBED SOURCE CODE */}
                <div className="space-y-4">
                  {/* Flask Backend source code */}
                  <div className="space-y-1.5">
                    <h4 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1">
                      <span className="bg-slate-200 text-slate-800 text-[9px] px-1.5 py-0.5 rounded font-mono font-black">server.py</span>
                      Backend Python (Flask API + Gemini Client)
                    </h4>
                    <div className="relative">
                      <pre className="font-mono text-[10px] bg-slate-900 text-slate-300 p-4 rounded-xl overflow-x-auto max-h-80 leading-normal block select-all">
{`import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from google import genai
from google.genai import types

app = Flask(__name__)
CORS(app)  # Enable Cross-Origin requests for Streamlit UI

# Initialize standard Google GenAI client (needs GEMINI_API_KEY environment variable)
client = genai.Client()

@app.route('/api/parse', methods=['POST'])
def parse_smart_input():
    data = request.json
    user_input = data.get("text", "")
    
    if not user_input:
        return jsonify({"error": "Input text is required"}), 400
        
    try:
        # Prompt definition instructing model to parse specific cashier inputs 
        response = client.models.generate_content(
            model='gemini-2.5-flash', # Or gemini-3.5-flash
            contents=f'Urai input kasir berikut harian: "{user_input}"',
            config=types.GenerateContentConfig(
                system_instruction="Anda adalah asisten parsing keuangan toko pulsa/warung di Indonesia harian. Ambil harga rupiah numeric, deskripsi item, kategori, dan type (CASH_IN / CASH_OUT). Jawab HANYA dalam format JSON valid.",
                response_mime_type="application/json",
                response_schema=types.Schema(
                    type=types.Type.OBJECT,
                    properties={
                        "description": types.Schema(type=types.Type.STRING),
                        "amount": types.Schema(type=types.Type.INTEGER),
                        "type": types.Schema(type=types.Type.STRING),
                        "category": types.Schema(type=types.Type.STRING),
                    },
                    required=["description", "amount", "type", "category"]
                )
            )
        )
        return response.text, 200, {'Content-Type': 'application/json'}
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(port=5000, debug=True)`}
                      </pre>
                    </div>
                  </div>

                  {/* Streamlit frontend source code */}
                  <div className="space-y-1.5">
                    <h4 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1">
                      <span className="bg-slate-200 text-slate-800 text-[9px] px-1.5 py-0.5 rounded font-mono font-black">app.py</span>
                      Frontend Dashboard (Streamlit Frontend App)
                    </h4>
                    <pre className="font-mono text-[10px] bg-slate-900 text-slate-300 p-4 rounded-xl overflow-x-auto max-h-80 leading-normal block select-all">
{`import streamlit as st
import requests
import pandas as pd
from datetime import datetime

st.set_page_config(page_title="Catat Kas UMKM", layout="wide", page_icon="📝")

st.title("📝 Pembukuan Kas Harian UMKM (Streamlit)")
st.caption("Peralatan Kasir Pintar Berbasis Kecerdasan Buatan (Google Gemini)")

# Initialize session state database if not exists
if "ledger" not in st.session_state:
    st.session_state.ledger = [
        {"id": 1, "description": "Modal awal kasir", "amount": 150000, "type": "CASH_IN", "category": "Modal Awal", "timestamp": "08:00 AM"},
        {"id": 2, "description": "Laba Penjualan Siang", "amount": 120000, "type": "CASH_IN", "category": "Pendapatan Penjualan", "timestamp": "12:30 PM"},
    ]

# Sidebar Menu Tabs
menu = ["📊 Dashboard & Buku Kas", "⌨️ Numpad Draf Cepat", "🤖 Lapor via Chat"]
choice = st.sidebar.selectbox("Pilih Layanan", menu)

if choice == "📊 Dashboard & Buku Kas":
    # Smart Input Baris Tunggal
    st.subheader("✨ Smart Input Satu Baris (AI Parser)")
    txt_input = st.text_input("Ketik pengeluaran langsung, cth: 'Beli kresek 15rb' atau 'Teh gelas 25 ribu'", "")
    
    if st.button("Catat Cerdas") and txt_input:
        with st.spinner("AI sedang menerjemahkan..."):
            try:
                # Proxy demand to Flask server
                res = requests.post("http://localhost:5000/api/parse", json={"text": txt_input})
                if res.status_code == 200:
                    parsed = res.json()
                    new_item = {
                        "id": len(st.session_state.ledger) + 1,
                        "description": parsed.get("description"),
                        "amount": parsed.get("amount"),
                        "type": parsed.get("type"),
                        "category": parsed.get("category"),
                        "timestamp": datetime.now().strftime("%H:%M %p")
                    }
                    st.session_state.ledger.append(new_item)
                    st.success(f"Berhasil dicatat: {new_item['description']} - Rp{new_item['amount']}")
                else:
                    st.error("Gagal melakukan parsing teks via Flask Server.")
            except:
                st.error("Koneksi Flask server offline. Pastikan server.py berjalan di port 5000.")

    # Show values in ledger database
    st.markdown("---")
    df = pd.DataFrame(st.session_state.ledger)
    st.dataframe(df)

elif choice == "⌨️ Numpad Draf Cepat":
    st.subheader("⌨️ Numpad Cepat Kasir")
    # Streamlit buttons layout representing cashiers numpad
    col1, col2, col3 = st.columns(3)
    val = st.text_input("Nominal Diketik", "0")
    # Quick numeric button layout could be configured here using widget keys
    st.info("Input numpad visual ini bisa dideploy menggunakan container streamlit-pad harian.")
`}
                    </pre>
                  </div>

                  {/* Requirements dependencies file */}
                  <div className="space-y-1.5">
                    <h4 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1">
                      <span className="bg-slate-200 text-slate-800 text-[9px] px-1.5 py-0.5 rounded font-mono font-black">requirements.txt</span>
                      Daftar Dependensi Python
                    </h4>
                    <pre className="font-mono text-[10px] bg-slate-900 text-slate-300 p-4 rounded-xl leading-normal block select-all">
{`streamlit>=1.30.0
flask>=3.0.0
flask-cors>=4.0.0
google-genai>=0.1.0
requests>=2.31.0
pandas>=2.0.0`}
                    </pre>
                  </div>
                </div>
              </motion.div>
            )}

          </div>

        </div>
      </main>

      {/* 3. ACTIVE/COMPLETING DRAFT TRANSACTION MODAL DIALOG */}
      <AnimatePresence>
        {editingTx && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 max-w-md w-full space-y-4"
            >
              <div className="flex items-center justify-between border-b pb-3 border-slate-100">
                <h3 className="font-extrabold text-base text-slate-950 flex items-center gap-1.5">
                  <Edit2 className="w-4 h-4 text-purple-600" />
                  Selesaikan / Lengkapi Draf Kasir
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingTx(null)}
                  className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1.5 rounded-lg select-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleUpdateTx} className="space-y-4 text-xs font-semibold">
                <div>
                  <label className="block text-slate-500 mb-1">Rincian Deskripsi Item</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:ring-1 focus:ring-purple-500 text-xs text-slate-800 font-bold"
                    value={editDesc}
                    onChange={e => setEditDesc(e.target.value)}
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Ubah nama generik sesuai isi belanja laci yang sebenarnya harian.</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Nominal (Rupiah)</label>
                    <input
                      type="number"
                      required
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:ring-1 focus:ring-purple-500 text-xs text-slate-800 font-bold"
                      value={editAmount}
                      onChange={e => setEditAmount(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 mb-1">Kategori Akuntansi</label>
                    <select
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:ring-1 focus:ring-purple-500 text-xs text-slate-800 font-bold"
                      value={editCategory}
                      onChange={e => setEditCategory(e.target.value)}
                    >
                      <option value="Bahan Baku">Bahan Baku</option>
                      <option value="Perlengkapan">Perlengkapan</option>
                      <option value="Keamanan & Kebersihan">Keamanan & Kebersihan</option>
                      <option value="Sewa & Utilitas">Sewa & Utilitas</option>
                      <option value="Gaji Karyawan">Gaji Karyawan</option>
                      <option value="Transportasi">Transportasi</option>
                      <option value="Operasional">Operasional</option>
                      <option value="Pendapatan Penjualan">Pendapatan Penjualan</option>
                      <option value="Lain-lain">Lain-lain</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 mb-1">Pesan Tambahan</label>
                  <textarea
                    rows={2}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:ring-1 focus:ring-purple-500 text-xs text-slate-800 font-medium"
                    placeholder="Minyak goreng merk sunco dibeli rudi saat antrian kasir..."
                    value={editNotes}
                    onChange={e => setEditNotes(e.target.value)}
                  />
                </div>

                <div className="flex gap-2 justify-end pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditingTx(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs rounded-lg shadow-md flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Selesaikan Draf Buku
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="mt-12 bg-white border-t border-slate-200 py-6 text-center select-none">
        <p className="text-xs text-slate-400 font-semibold flex items-center justify-center gap-1">
          Catat Kas UMKM • Crafted as an interactive sandbox prototype in React with Indonesian AI integrations.
        </p>
      </footer>

    </div>
  );
}
