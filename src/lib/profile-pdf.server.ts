import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import type { PublicProfile } from "./profile-types";

const pageSize: [number, number] = [595.28, 841.89];
const margin = 48;
const ink = rgb(0.11, 0.14, 0.15);
const muted = rgb(0.38, 0.43, 0.44);
const green = rgb(0.06, 0.42, 0.33);

function cleanText(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7e\u00c0-\u00ff]/g, "?")
    .replace(/\s+/g, " ")
    .trim();
}

export function wrapPdfText(value: string, font: PDFFont, size: number, maxWidth: number) {
  const text = cleanText(value);
  if (!text) return [];
  const lines: string[] = [];
  let line = "";

  for (const word of text.split(" ")) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    let chunk = "";
    for (const character of word) {
      const next = chunk + character;
      if (chunk && font.widthOfTextAtSize(next, size) > maxWidth) {
        lines.push(chunk);
        chunk = character;
      } else {
        chunk = next;
      }
    }
    line = chunk;
  }
  if (line) lines.push(line);
  return lines;
}

class CvWriter {
  page: PDFPage;
  y = pageSize[1] - margin;

  constructor(
    readonly document: PDFDocument,
    readonly regular: PDFFont,
    readonly bold: PDFFont,
  ) {
    this.page = document.addPage(pageSize);
  }

  addPage() {
    this.page = this.document.addPage(pageSize);
    this.y = pageSize[1] - margin;
  }

  ensure(height: number) {
    if (this.y - height < 62) this.addPage();
  }

  text(value: string, size = 10, bold = false, color = ink, maxWidth = pageSize[0] - margin * 2) {
    const font = bold ? this.bold : this.regular;
    const lines = wrapPdfText(value, font, size, maxWidth);
    for (const line of lines) {
      this.ensure(size * 1.45);
      this.page.drawText(line, { x: margin, y: this.y - size, size, font, color });
      this.y -= size * 1.45;
    }
  }

  heading(value: string) {
    this.ensure(36);
    this.y -= 6;
    this.text(value.toUpperCase(), 11, true, green);
    this.page.drawLine({
      start: { x: margin, y: this.y + 2 },
      end: { x: pageSize[0] - margin, y: this.y + 2 },
      thickness: 0.6,
      color: rgb(0.78, 0.82, 0.8),
    });
    this.y -= 12;
  }

  space(height = 8) {
    this.y -= height;
  }
}

export async function buildProfileCv(profile: PublicProfile, profileUrl: string) {
  const document = await PDFDocument.create();
  document.setTitle(`CV ${cleanText(profile.displayName)} — ProveWork`);
  document.setAuthor(cleanText(profile.displayName));
  document.setSubject("CV dengan pengalaman mikro terverifikasi ProveWork");
  document.setCreator("ProveWork");
  document.setProducer("ProveWork");

  const [regular, bold] = await Promise.all([
    document.embedFont(StandardFonts.Helvetica),
    document.embedFont(StandardFonts.HelveticaBold),
  ]);
  const writer = new CvWriter(document, regular, bold);
  const qrData = await QRCode.toDataURL(profileUrl, { width: 256, margin: 1, errorCorrectionLevel: "H" });
  const qr = await document.embedPng(qrData);
  writer.page.drawImage(qr, { x: pageSize[0] - margin - 72, y: pageSize[1] - margin - 72, width: 72, height: 72 });

  writer.text(profile.displayName, 24, true, ink, 370);
  if (profile.headline) writer.text(profile.headline, 12, false, green, 370);
  if (profile.location) writer.text(profile.location, 10, false, muted, 370);
  writer.y = Math.min(writer.y, pageSize[1] - margin - 88);
  writer.space(8);

  if (profile.bio) {
    writer.heading("Ringkasan profesional");
    writer.text(profile.bio, 10, false, ink);
    writer.space(8);
  }

  writer.heading("Badge reputasi");
  writer.text(
    profile.badge
      ? `${profile.badge.name} - ${profile.badge.attestationCount} atestasi valid, rata-rata skor ${profile.badge.averageScore}/100.`
      : "Belum memiliki badge reputasi. Badge dihitung hanya dari atestasi valid.",
    10,
  );
  writer.space(8);

  writer.heading("Keterampilan");
  writer.text(profile.skills.length ? profile.skills.map((skill) => skill.name).join(" | ") : "Belum ada keterampilan yang dicantumkan.", 10);
  writer.space(8);

  writer.heading("Pengalaman terverifikasi");
  if (!profile.projects.length) {
    writer.text("Belum ada atestasi valid yang dibagikan pada profil ini.", 10, false, muted);
  }
  for (const project of profile.projects) {
    writer.ensure(58);
    writer.text(project.taskTitle, 11, true);
    const date = new Date(project.issuedAt).toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" });
    writer.text(`${project.level} | Skor ${project.score}/100 | ${date}`, 9, false, green);
    writer.text(`Kode atestasi: ${project.code}`, 9, false, muted);
    writer.space(8);
  }

  if (profile.walletAddress) {
    writer.heading("Identitas publik");
    writer.text(`Wallet Solana: ${profile.walletAddress}`, 9, false, muted);
    writer.text(`Profil terverifikasi: ${profileUrl}`, 9, false, muted);
  }

  const pages = document.getPages();
  pages.forEach((page, index) => {
    page.drawLine({ start: { x: margin, y: 48 }, end: { x: pageSize[0] - margin, y: 48 }, thickness: 0.5, color: rgb(0.78, 0.82, 0.8) });
    page.drawText(cleanText(profileUrl), { x: margin, y: 32, size: 8, font: regular, color: muted, maxWidth: 390 });
    page.drawText(`ProveWork | ${index + 1}/${pages.length}`, { x: pageSize[0] - margin - 90, y: 32, size: 8, font: regular, color: muted });
  });

  return document.save();
}
