import type { Attestation, AuditEvent, Submission, Task } from "./types";

export const DEMO_EMPLOYER = "EmPLoy3rDemo1111111111111111111111111111111";
export const DEMO_TALENT = "TaLent9Demo22222222222222222222222222222222";

const d = (days: number) => new Date(Date.now() - days * 864e5).toISOString();

const tasks: Task[] = [
  { id: "task-ui01", title: "Redesain halaman login aplikasi UMKM", description: "Buat mockup halaman login mobile yang aksesibel untuk aplikasi kasir UMKM, termasuk state error.", rubric: [{ criterion: "Aksesibilitas kontras", weight: 40 }, { criterion: "Kelengkapan state", weight: 30 }, { criterion: "Konsistensi visual", weight: 30 }], employer: DEMO_EMPLOYER, status: "open", createdAt: d(6) },
  { id: "task-dt02", title: "Bersihkan dataset penjualan bulanan", description: "Normalisasi format tanggal, hapus duplikat, dan dokumentasikan langkah pembersihan data penjualan dummy.", rubric: [{ criterion: "Akurasi pembersihan data", weight: 50 }, { criterion: "Dokumentasi langkah", weight: 50 }], employer: DEMO_EMPLOYER, status: "open", createdAt: d(4) },
  { id: "task-cp03", title: "Tulis 5 caption media sosial", description: "Tulis lima caption Instagram untuk peluncuran produk kopi lokal dengan nada santai dan ajakan bertindak.", rubric: [{ criterion: "Relevansi produk", weight: 40 }, { criterion: "Ajakan bertindak", weight: 30 }, { criterion: "Tata bahasa", weight: 30 }], employer: DEMO_EMPLOYER, status: "closed", createdAt: d(10) },
];

const submissions: Submission[] = [
  { id: "sub-a1", taskId: "task-ui01", talent: DEMO_TALENT, talentName: "Rina P.", proofText: "Saya membuat mockup login dengan rasio kontras AA, menambahkan state error, loading, dan sukses. Konsistensi visual dijaga dengan token warna dan tipografi yang sama di seluruh layar.", proofUrl: "https://example.com/figma-dummy", status: "scored", ai: { score: 82, summary: "Bukti baik, beberapa kriteria dapat diperdalam.", breakdown: [{ criterion: "Aksesibilitas kontras", score: 86 }, { criterion: "Kelengkapan state", score: 80 }, { criterion: "Konsistensi visual", score: 78 }] }, createdAt: d(3) },
  { id: "sub-c1", taskId: "task-cp03", talent: DEMO_TALENT, talentName: "Rina P.", proofText: "Lima caption dengan fokus relevansi produk kopi arabika lokal, masing-masing dengan ajakan bertindak berbeda dan tata bahasa yang sudah diperiksa.", proofUrl: "", status: "approved", ai: { score: 88, summary: "Bukti sangat lengkap dan relevan dengan rubrik.", breakdown: [{ criterion: "Relevansi produk", score: 90 }, { criterion: "Ajakan bertindak", score: 87 }, { criterion: "Tata bahasa", score: 86 }] }, createdAt: d(8) },
];

const attestations: Attestation[] = [
  { code: "PW-7K2Q9X", submissionId: "sub-c1", talent: DEMO_TALENT, taskTitle: "Tulis 5 caption media sosial", level: "Gold", hash: "9f2c4e1a7b3d5f60a1c2e3b4d5f60718293a4b5c6d7e8f901a2b3c4d5e6f7081", status: "valid", timestamp: d(7), txSig: "5sim" + "DevnetTx8h3K2mQ9xLwP4r7Vn" },
];

const audit: AuditEvent[] = [
  { id: "ev-3", at: d(7), actor: DEMO_EMPLOYER, action: "attestation.issue", target: "PW-7K2Q9X", detail: "Level Gold dicatat (simulasi devnet)" },
  { id: "ev-2", at: d(7), actor: DEMO_EMPLOYER, action: "submission.approve", target: "sub-c1", detail: "Skor AI 88 dikonfirmasi" },
  { id: "ev-1", at: d(10), actor: DEMO_EMPLOYER, action: "task.create", target: "task-cp03", detail: "Tulis 5 caption media sosial" },
];

export const seed = { tasks, submissions, attestations, audit };
