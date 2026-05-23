/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Lazy utility to get the Gemini AI client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.warn("⚠️ GEMINI_API_KEY is not configured or still matches placeholder. Using fallback heuristic parser.");
    return null;
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

// Global in-memory storage initialized with realistic UMKM cashflow data
let database: {
  transactions: any[];
  rekaps: any[];
  startingCash: number;
} = {
  startingCash: 150000, // Rp 150.000 starting cash in cashier drawer
  transactions: [
    {
      id: "tx-init-1",
      description: "Modal awal laci kasir",
      amount: 150000,
      type: "CASH_IN",
      category: "Modal Awal",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 10).toISOString(), // 10 hours ago
      source: "manual",
      isDraft: false,
    },
    {
      id: "tx-init-2",
      description: "Penjualan Nasi Goreng Gila - 5 porsi",
      amount: 110000,
      type: "CASH_IN",
      category: "Pendapatan Penjualan",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(), // 8 hours ago
      source: "manual",
      isDraft: false,
    },
    {
      id: "tx-init-3",
      description: "Kresek hitam isi 100 lembar",
      amount: 150000, // wait, 15rb
      category: "Perlengkapan",
      // let's adjust typical amount to match "Kresek hitam 15rb" from user story:
    },
  ],
  rekaps: [],
};

// Reset databases to matching state
const defaultTransactions = [
  {
    id: "tx-1",
    description: "Modal awal laci kasir",
    amount: 150000,
    type: "CASH_IN",
    category: "Modal Awal",
    timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    source: "manual",
    isDraft: false
  },
  {
    id: "tx-2",
    description: "Pendapatan Nasi Goreng & Es Teh (Siang)",
    amount: 245000,
    type: "CASH_IN",
    category: "Pendapatan Penjualan",
    timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    source: "manual",
    isDraft: false
  },
  {
    id: "tx-3",
    description: "Beli Minyak Goreng Bimoli 2L",
    amount: 38000,
    type: "CASH_OUT",
    category: "Bahan Baku",
    timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    source: "smart_input",
    isDraft: false
  },
  {
    id: "tx-4",
    description: "Uang Keamanan & Kebersihan Pasar",
    amount: 5000,
    type: "CASH_OUT",
    category: "Keamanan & Kebersihan",
    timestamp: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    source: "widget",
    isDraft: false
  },
  {
    id: "tx-5",
    description: "Beli Es Batu Balok 2 unit",
    amount: 14000,
    type: "CASH_OUT",
    category: "Bahan Baku",
    timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    source: "wa",
    isDraft: false
  },
  {
    id: "tx-6",
    description: "Gas LPG Melon 3kg",
    amount: 22000,
    type: "CASH_OUT",
    category: "Operasional",
    timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    source: "numpad_draft",
    isDraft: true,
    notes: "Numpad draft cepat - perlu lengkapi detail"
  }
];

database.transactions = [...defaultTransactions];

// Safe heuristic fallback parser in case Gemini API is offline or has no key
function parseTextWithHeuristics(userInput: string): {
  description: string;
  amount: number;
  type: "CASH_IN" | "CASH_OUT";
  category: string;
  isFallback: boolean;
} {
  const text = userInput.toLowerCase();
  
  // Extract number
  // Match things like "15rb", "15k", "15.000", "15000", "15 ribu", "rp 15.000", "rp. 15.000" etc.
  let amount = 0;
  
  // Replace symbols for easier processing
  const cleanedText = text
    .replace(/rp\.?/g, "")
    .replace(/ribu/g, "000")
    .replace(/rb/g, "000")
    .replace(/jt/g, "000000")
    .replace(/juta/g, "000000")
    .replace(/k\b/g, "000");

  const numbers = cleanedText.match(/\d+([\.,]\d+)*/g);
  if (numbers && numbers.length > 0) {
    // Take the last or largest number as amount
    const rawNum = numbers[0].replace(/[\.,]/g, "");
    amount = parseInt(rawNum, 10) || 0;
  }

  // Guess type
  let type: "CASH_IN" | "CASH_OUT" = "CASH_OUT"; // Default is expense
  const cashInKeywords = ["jual", "laba", "pendapatan", "terima", "omset", "kembalian sisa", "modal", "setor", "masuk", "pay", "dapat", "kasir masuk"];
  const isCashIn = cashInKeywords.some(keyword => text.includes(keyword));
  if (isCashIn) {
    type = "CASH_IN";
  }

  // Clean description by removing currency words & numbers
  let description = userInput;
  // Clean off typical price phrases
  description = description
    .replace(/(?:rp\.?\s*)?\d+(?:\.\d+)*(?:\s*(?:ribu|rb|jt|juta|k|rupiah))?/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!description || description.length < 2) {
    description = userInput; // fallback
  }

  // Guess category
  let category = "Operasional";
  if (type === "CASH_IN") {
    category = text.includes("modal") ? "Modal Awal" : "Pendapatan Penjualan";
  } else {
    if (text.includes("minyak") || text.includes("beras") || text.includes("teh") || text.includes("es") || text.includes("daging") || text.includes("bumbu") || text.includes("sayur") || text.includes("bahan")) {
      category = "Bahan Baku";
    } else if (text.includes("kresek") || text.includes("plastik") || text.includes("cup") || text.includes("sedotan") || text.includes("kotak") || text.includes("kertas")) {
      category = "Perlengkapan";
    } else if (text.includes("sampah") || text.includes("keamanan") || text.includes("pasar") || text.includes("bersih") || text.includes("retribusi")) {
      category = "Keamanan & Kebersihan";
    } else if (text.includes("sewa") || text.includes("listrik") || text.includes("token") || text.includes("air") || text.includes("wi-fi") || text.includes("wifi")) {
      category = "Sewa & Utilitas";
    } else if (text.includes("gaji") || text.includes("bayar rudi") || text.includes("karyawan") || text.includes("bonus")) {
      category = "Gaji Karyawan";
    } else if (text.includes("bensin") || text.includes("parkir") || text.includes("kurir") || text.includes("ojek") || text.includes("ongkir")) {
      category = "Transportasi";
    }
  }

  return {
    description,
    amount,
    type,
    category,
    isFallback: true
  };
}

// LLM Parsing using Gemini API
async function parseTextWithGemini(userInput: string): Promise<{
  description: string;
  amount: number;
  type: "CASH_IN" | "CASH_OUT";
  category: string;
  isFallback: boolean;
}> {
  const client = getGeminiClient();
  if (!client) {
    return parseTextWithHeuristics(userInput);
  }

  try {
    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Parse input pencatatan kas harian UMKM berikut menjadi rincian terstruktur.
Input: "${userInput}"`,
      config: {
        systemInstruction: `Anda adalah asisten keuangan pintar khusus pengelola kasir warung/toko UMKM di Indonesia.
Diberikan satu baris kalimat pengeluaran atau pemasukan kasir harian. Tugas Anda adalah melakukan parsing data nominal rupiah, deskripsi item/kegiatan, kategori akuntansi sederhana yang tepat untuk UMKM, dan tipe transaksi (CASH_IN untuk pemasukan/omset, CASH_OUT untuk pengeluaran/belanja).

Contoh interpretasi:
- "Kresek hitam 15rb" -> amount: 15000, description: "Kresek Hitam", type: "CASH_OUT", category: "Perlengkapan"
- "Es teh 5 gelas 25rb" (ini artinya penjualan/pendapatan teh) -> amount: 25000, description: "Es teh 5 gelas", type: "CASH_IN", category: "Pendapatan Penjualan"
- "Bayar sampah pasar 2000" -> amount: 2000, description: "Bayar sampah pasar", type: "CASH_OUT", category: "Keamanan & Kebersihan"
- "Beli LPG melon di pangkalan 22k" -> amount: 22000, description: "Gas LPG Melon", type: "CASH_OUT", category: "Operasional"
- "Sisa kembalian bensin kurir 10.000" -> amount: 10000, description: "Sisa kembalian bensin kurir", type: "CASH_IN", category: "Transportasi"

Pilihan kategori harus salah satu dari:
- "Bahan Baku" (misal: minyak, beras, bumbu, ayam, es batu balok)
- "Perlengkapan" (misal: kantong plastik, cup kopi, kotak makan, sedotan, lakban)
- "Keamanan & Kebersihan" (misal: uang sampah bulanan, retribusi keamanan pasar, kebersihan laci)
- "Sewa & Utilitas" (misal: bayar sewa kios, listrik token, air PDAM, internet wifi)
- "Gaji Karyawan" (misal: gaji harian kasir, bonus anak magang, bayar rudi)
- "Transportasi" (misal: bensin kurir, ongkir belanja grosir, parkir motor)
- "Operasional" (misal: gas LPG, alat pembersih elpiji, sapu rusak, ATK, pemadam mini)
- "Pendapatan Penjualan" (misal: jualan makanan, omset harian, pembayaran catering)
- "Modal Awal" (setoran kas awal)
- "Lain-lain" (jika tidak masuk ke kategori mana pun)`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING, description: "Nama item atau kegiatan transaksi, gunakan penulisan rapi dengan huruf kapital di awal kata" },
            amount: { type: Type.INTEGER, description: "Nominal uang dalam rupiah harganya, dikonversi utuh (misal 15rb menjadi 15000)" },
            type: { type: Type.STRING, description: "Hubungan aliran kas: wajib berkas 'CASH_IN' atau 'CASH_OUT'" },
            category: { type: Type.STRING, description: "Kategori akuntansi sederhana yang paling relevan bagi pedagang UMKM" }
          },
          required: ["description", "amount", "type", "category"]
        }
      }
    });

    const parsedText = response.text?.trim() || "{}";
    const data = JSON.parse(parsedText);
    
    return {
      description: data.description || userInput,
      amount: data.amount || 0,
      type: data.type === "CASH_IN" ? "CASH_IN" : "CASH_OUT",
      category: data.category || "Lain-lain",
      isFallback: false
    };
  } catch (error) {
    console.error("Error calling Gemini API parser, using fallback:", error);
    return parseTextWithHeuristics(userInput);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // 1. Get transactions sorted by latest timestamp
  app.get("/api/transactions", (req, res) => {
    res.json({
      transactions: database.transactions,
      rekaps: database.rekaps,
      startingCash: database.startingCash,
    });
  });

  // 2. Clear / Reset to default initial transactions for evaluation
  app.post("/api/transactions/reset", (req, res) => {
    database.transactions = [...defaultTransactions];
    database.rekaps = [];
    database.startingCash = 150000;
    res.json({ success: true, transactions: database.transactions });
  });

  // 3. Post a new transaction manually or with finished draft
  app.post("/api/transactions", (req, res) => {
    const { description, amount, type, category, source, isDraft, timestamp, notes } = req.body;
    
    if (!description || !amount || !type) {
      return res.status(400).json({ error: "Kolom description, amount, dan type wajib diisi." });
    }

    const newTx = {
      id: "tx-" + Date.now() + Math.floor(Math.random() * 1000),
      description: description.trim(),
      amount: Number(amount),
      type: type === "CASH_IN" ? "CASH_IN" : "CASH_OUT",
      category: category || "Lain-lain",
      timestamp: timestamp || new Date().toISOString(),
      source: source || "manual",
      isDraft: isDraft === true,
      notes: notes || ""
    };

    database.transactions.push(newTx);
    res.json({ success: true, transaction: newTx });
  });

  // 4. Update an existing transaction (e.g. completing draft)
  app.post("/api/transactions/update", (req, res) => {
    const { id, description, amount, type, category, isDraft, notes } = req.body;
    
    const index = database.transactions.findIndex(t => t.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Transaksi tidak ditemukan." });
    }

    const existing = database.transactions[index];
    database.transactions[index] = {
      ...existing,
      description: description !== undefined ? description.trim() : existing.description,
      amount: amount !== undefined ? Number(amount) : existing.amount,
      type: type !== undefined ? type : existing.type,
      category: category !== undefined ? category : existing.category,
      isDraft: isDraft !== undefined ? isDraft === true : existing.isDraft,
      notes: notes !== undefined ? notes : existing.notes
    };

    res.json({ success: true, transaction: database.transactions[index] });
  });

  // 5. Delete transaction
  app.delete("/api/transactions/:id", (req, res) => {
    const id = req.params.id;
    database.transactions = database.transactions.filter(t => t.id !== id);
    res.json({ success: true, id });
  });

  // 6. Smart Input Parse (Gemini Powered)
  app.post("/api/transactions/parse", async (req, res) => {
    const { text } = req.body;
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: "Teks input kosong." });
    }

    const result = await parseTextWithGemini(text);
    res.json(result);
  });

  // 7. Whatsapp Simulation Webhook - Type WA Chat and get added to cashflow ledger immediately
  app.post("/api/whatsapp-simulate", async (req, res) => {
    const { message } = req.body;
    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: "Sms/Pesan WA kosong." });
    }

    // Use Gemini or Fallback parser to break down the WA message
    const parsed = await parseTextWithGemini(message);
    
    // Add transaction to DB immediately
    const formattedDate = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const newTx = {
      id: "tx-wa-" + Date.now(),
      description: `[WA Bot] ${parsed.description}`,
      amount: parsed.amount,
      type: parsed.type,
      category: parsed.category,
      timestamp: new Date().toISOString(),
      source: "wa" as const,
      isDraft: false,
      notes: `Dilaporkan via WA Karyawan pukul ${formattedDate}`
    };

    database.transactions.push(newTx);

    // Formulate a beautiful WA automated response
    const localeAmount = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(parsed.amount);
    const tipeUlas = parsed.type === "CASH_IN" ? "Penerimaan Kasir 📈" : "Pengeluaran Kasir 📉";
    const waResponse = `*CASHBOT ACCOUNTING SYSTEM* 🤖✅

Terima kasih laporan Anda berhasil dicatat!
------------------------------------
📝 *Detail:* "${parsed.description}"
💰 *Nominal:* ${localeAmount}
🏷️ *Kategori:* ${parsed.category}
📊 *Tipe:* ${tipeUlas}
🕒 *Waktu:* ${formattedDate}

_Data otomatis masuk ke dashboard pusat. Ketik laporan baru kapan saja._`;

    res.json({
      success: true,
      transaction: newTx,
      botReply: waResponse,
      parsed
    });
  });

  // 8. Cashier Drawer Audit & Rekapitulasi (Auto-Rekap Laci Kasir)
  app.post("/api/rekap-laci-kasir", async (req, res) => {
    const { physicalCash } = req.body;
    if (physicalCash === undefined || isNaN(physicalCash)) {
      return res.status(400).json({ error: "Uang fisik di laci tidak valid." });
    }

    // Calculate expected cash balance in system
    // expected = startingCash + sum(CASH_IN) - sum(CASH_OUT) (exclude drafts? Or include? Let's exclude drafts from actual expected cash, or show both. Let's base on completed non-draft transactions for real cash).
    let cashInTotal = 0;
    let cashOutTotal = 0;

    database.transactions.forEach(t => {
      if (!t.isDraft) {
        if (t.type === "CASH_IN") {
          cashInTotal += t.amount;
        } else {
          cashOutTotal += t.amount;
        }
      }
    });

    // starting balance is already a CASH_IN "Modal awal laci kasir" which is added to balance!
    // But let's avoid double counting: "Modal awal laci kasir" of 150k is already a CASH_IN of 150k.
    // So current expected balance is: sum(CASH_IN) - sum(CASH_OUT)
    const expectedCash = cashInTotal - cashOutTotal;
    const difference = physicalCash - expectedCash;

    // Use Gemini to analyze discrepancy or output tips
    const client = getGeminiClient();
    let analysis = "";

    const conditionText = difference === 0 
      ? "Laci Kasir Seimbang Sempurna (Serasi)" 
      : difference > 0 
      ? `Selisih Lebih: Uang laci fisik LEBIH BANYAK sebesar Rp ${Math.abs(difference)} dibanding pencatatan komputer`
      : `Selisih Kurang: Uang laci fisik KURANG sebesar Rp ${Math.abs(difference)} dibanding pencatatan komputer`;

    if (client) {
      try {
        const response = await client.models.generateContent({
          model: "gemini-3.5-flash",
          contents: `Analisis situasi laci kasir warung UMKM ini dan berikan saran solusi pendek, praktis, ramah keuangan mikro:
- Uang Fisik Aktual di laci: Rp ${physicalCash}
- Saldo Komputer Seharusnya: Rp ${expectedCash}
- Selisih (Fisik - Komputer): Rp ${difference} (${conditionText})
- Statistik Hari Ini: Pemasukan Kasir Rp ${cashInTotal}, Belanja Pengeluaran Rp ${cashOutTotal}`,
          config: {
            systemInstruction: `Anda adalah penasihat akuntansi ramah untuk warung kelontong, depot makan dan kafe kecil di Indonesia.
Berikan analisis 3-4 kalimat singkat dan berbobot dalam bahasa Indonesia kasual yang bersahabat (tidak terlalu kaku akuntansi).
- Jika selisih tepat 0: Puji kedisiplinan kasir, katakan pertahankan.
- Jika selisih minus (uang kurang): Berikan dugaan penyebab realistis di warung (misal: kembalian berlebih, ada nota pengeluaran kecil beli es batu/keamanan belum dicatat karyawan, atau bayar kurir terselip).
- Jika selisih plus (uang lebih): Jelaskan kemungkinan sumbernya (misal: konsumen menolak kembalian kecil, salah hitung modal kembalian awal, atau ada tip dari pembeli masuk laci tanpa dicatat).
Berikan tips operasional yang sangat realistis untuk besok.`,
          }
        });
        analysis = response.text || "";
      } catch (e) {
        console.error("Gemini rekap analysis error:", e);
      }
    }

    if (!analysis) {
      // Heuristic feedback in case Gemini doesn't respond
      if (difference === 0) {
        analysis = "Luar biasa! Pencatatan kas harian Anda cocok sempurna dengan uang di laci fisik. Semua transaksi terekam disiplin. Pertahankan kedisiplinan ini!";
      } else if (difference > 0) {
        analysis = `Ada selisih lebih sebesar Rp ${new Intl.NumberFormat("id-ID").format(Math.abs(difference))}. Kemungkinan besar disebabkan oleh pembeli yang tidak mengambil kembalian recehnya, salah memberikan kembalian, atau ada modal tambahan kasir yang tercampur. Bagus, tapi pastikan dicatat agar pembukuan tetap transparan.`;
      } else {
        analysis = `Terdapat selisih kurang sebesar Rp ${new Intl.NumberFormat("id-ID").format(Math.abs(difference))}. Kemungkinan ada pengeluaran kecil darurat yang lupa dicatat (seperti bayar parkir ojek grosir atau isi es batu darurat), atau kasir salah memberikan kembalian kepada pembeli. Besok, biasakan langsung mencatat selembar nota pun via Smart Input agar tidak lupa.`;
      }
    }

    const rekap = {
      id: "rekap-" + Date.now(),
      physicalCash,
      expectedCash,
      difference,
      analysis,
      timestamp: new Date().toISOString(),
    };

    database.rekaps.push(rekap);

    res.json({
      success: true,
      rekap
    });
  });

  // Serve static files in production or hook up Vite middlewares in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Cashflow UMKM Server running on http://localhost:${PORT}`);
    console.log(`Port ingress routed: 3000`);
  });
}

startServer();
