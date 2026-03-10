import { useState, useMemo, useEffect, useCallback } from "react";

// ─── STORAGE ──────────────────────────────────────────────────────
const STORAGE_MANDATES = "sublife-mandates-v1";
const STORAGE_CATALOG  = "sublife-catalog-v1";
const STORAGE_SETTINGS = "sublife-settings-v1";
const STORAGE_WILLS    = "sublife-wills-v1";
const STORAGE_TASKS    = "sublife-tasks-v1";

// ─── 遺言状テンプレート ───────────────────────────────────────────
const WILL_TEMPLATES = [
  {
    id: "digital_assets",
    title: "デジタル資産処理指示書",
    desc: "SaaS解約・SNS削除・データ消去の指示をまとめたもの",
    icon: "📱", premium: false, recommended: true,
    sections: ["SaaSサービス解約指示", "SNSアカウント削除指示", "クラウドデータ消去指示"],
  },
  {
    id: "digital_inheritance",
    title: "デジタル財産相続指示書",
    desc: "暗号資産・ポイント・デジタルコンテンツの相続先を指定",
    icon: "💰", premium: false, recommended: false,
    sections: ["暗号資産・NFTの相続先指定", "ポイント・マイル相続指示", "デジタルコンテンツ引き継ぎ"],
  },
  {
    id: "account_handover",
    title: "アカウント引継ぎ指示書",
    desc: "特定アカウントを誰に引き継ぐか指定",
    icon: "🔑", premium: false, recommended: false,
    sections: ["引継ぎアカウント一覧", "引継ぎ先の指定", "アクセス情報の管理方法"],
  },
  {
    id: "comprehensive",
    title: "包括的デジタル遺言状",
    desc: "上記すべてを含む包括的な書類（公正証書対応）",
    icon: "📜", premium: true, recommended: false,
    sections: ["デジタル資産処理指示", "財産相続指示", "アカウント引継ぎ", "公証役場認証申請"],
  },
];

const NOTARY_OFFICES = [
  { id: 1, name: "東京公証人合同役場", address: "東京都千代田区霞が関1-1-1", phone: "03-0000-0001", available: true },
  { id: 2, name: "新宿公証役場",       address: "東京都新宿区新宿3-1-1",     phone: "03-0000-0002", available: true },
  { id: 3, name: "渋谷公証役場",       address: "東京都渋谷区道玄坂1-1-1",   phone: "03-0000-0003", available: false },
  { id: 4, name: "大阪公証人合同役場", address: "大阪府大阪市中央区大手前1-1", phone: "06-0000-0001", available: true },
];

const TASK_CATEGORIES = [
  { id: "mandate", label: "委任状",   color: "#1565C0", icon: "📄" },
  { id: "will",    label: "遺言状",   color: "#7B2FBE", icon: "📜" },
  { id: "saas",    label: "SaaS管理", color: "#1E7A3A", icon: "📱" },
  { id: "myna",    label: "マイナ",   color: "#1565C0", icon: "🪪" },
  { id: "other",   label: "その他",   color: "#7A8F7A", icon: "📌" },
];

const DEFAULT_SETTINGS = {
  esignService: "",          // 選択中の電子契約サービスID
  esignApiKey: "",           // APIキー（表示用マスク）
  esignWebhookUrl: "",       // Webhook URL
  officeName: "",            // 事務所名
  officeEmail: "",           // 事務所メール
  officePhone: "",           // 事務所電話
  autoSendOnMandate: false,  // 委任状作成時に自動送信
};

async function storageGet(key) {
  try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; }
  catch { return null; }
}
async function storageSet(key, val) {
  try { await window.storage.set(key, JSON.stringify(val)); } catch (e) { console.error(e); }
}

// ─── CONSTANTS ───────────────────────────────────────────────────
const DEFAULT_CATALOG = [
  { id: 1,  name: "Netflix",             price: 1490, category: "動画",       cancelMethod: "Web",    url: "https://netflix.com",          verified: true,  logo: "🎬" },
  { id: 2,  name: "Amazon Prime Video",  price: 600,  category: "動画",       cancelMethod: "Web",    url: "https://amazon.co.jp",         verified: true,  logo: "📦" },
  { id: 3,  name: "Disney+",             price: 990,  category: "動画",       cancelMethod: "Web",    url: "https://disneyplus.com",       verified: true,  logo: "🏰" },
  { id: 4,  name: "U-NEXT",             price: 2189,  category: "動画",       cancelMethod: "Web",    url: "https://unext.jp",             verified: true,  logo: "▶️" },
  { id: 5,  name: "Hulu",               price: 1026,  category: "動画",       cancelMethod: "Web",    url: "https://hulu.jp",              verified: true,  logo: "🎥" },
  { id: 6,  name: "Spotify",             price: 980,  category: "音楽",       cancelMethod: "Web",    url: "https://spotify.com",          verified: true,  logo: "🎵" },
  { id: 7,  name: "Apple Music",        price: 1080,  category: "音楽",       cancelMethod: "設定アプリ", url: "https://apple.com",          verified: true,  logo: "🍎" },
  { id: 8,  name: "YouTube Music",       price: 980,  category: "音楽",       cancelMethod: "Web",    url: "https://music.youtube.com",    verified: true,  logo: "🎶" },
  { id: 9,  name: "AWA",                 price: 960,  category: "音楽",       cancelMethod: "Web",    url: "https://awa.fm",               verified: true,  logo: "🎸" },
  { id: 10, name: "Claude Pro",         price: 3000,  category: "AI",         cancelMethod: "Web",    url: "https://claude.ai",            verified: true,  logo: "🤖" },
  { id: 11, name: "ChatGPT Plus",       price: 3000,  category: "AI",         cancelMethod: "Web",    url: "https://chat.openai.com",      verified: true,  logo: "💬" },
  { id: 12, name: "Copilot Pro",        price: 3200,  category: "AI",         cancelMethod: "Web",    url: "https://microsoft.com",        verified: true,  logo: "🪟" },
  { id: 13, name: "Microsoft 365",      price: 1490,  category: "ビジネス",   cancelMethod: "Web",    url: "https://microsoft.com",        verified: true,  logo: "📊" },
  { id: 14, name: "Adobe Creative Cloud", price: 6480, category: "ビジネス",  cancelMethod: "Web",    url: "https://adobe.com",            verified: true,  logo: "🎨" },
  { id: 15, name: "Slack",               price: 925,  category: "ビジネス",   cancelMethod: "Web",    url: "https://slack.com",            verified: true,  logo: "💼" },
  { id: 16, name: "Notion",             price: 1650,  category: "ビジネス",   cancelMethod: "Web",    url: "https://notion.so",            verified: true,  logo: "📝" },
  { id: 17, name: "Dropbox Plus",       price: 1200,  category: "ストレージ", cancelMethod: "Web",    url: "https://dropbox.com",          verified: true,  logo: "💾" },
  { id: 18, name: "iCloud+ 200GB",       price: 400,  category: "ストレージ", cancelMethod: "設定アプリ", url: "https://apple.com",          verified: true,  logo: "☁️" },
  { id: 19, name: "Google One 100GB",    price: 250,  category: "ストレージ", cancelMethod: "Web",    url: "https://one.google.com",       verified: true,  logo: "🔵" },
  { id: 20, name: "日経新聞電子版",      price: 4277,  category: "ニュース",   cancelMethod: "電話",   url: "https://nikkei.com",           verified: true,  logo: "📰" },
  { id: 21, name: "朝日新聞デジタル",    price: 1980,  category: "ニュース",   cancelMethod: "Web",    url: "https://asahi.com",            verified: true,  logo: "🗞️" },
  { id: 22, name: "楽天プレミアム",      price: 2149,  category: "EC",         cancelMethod: "Web",    url: "https://rakuten.co.jp",        verified: true,  logo: "🛍️" },
  { id: 23, name: "NHKネット受信料",     price: 1100,  category: "公共",       cancelMethod: "電話",   url: "https://nhk.or.jp",            verified: true,  logo: "📺" },
  { id: 24, name: "Apple Fitness+",     price: 1200,  category: "フィットネス", cancelMethod: "設定アプリ", url: "https://apple.com",        verified: true,  logo: "🏃" },
];

const ALL_CATEGORIES = ["すべて", "動画", "音楽", "AI", "ビジネス", "ストレージ", "ニュース", "EC", "公共", "フィットネス", "その他"];

const MOCK_CLIENTS = [
  { id: 1, name: "田中 義雄", age: 72, status: "active", email: "tanaka@example.com", phone: "090-1234-5678",
    delegateName: "田中 花子（長女）", delegateType: "family",
    saas: [{ catalogId: 1 }, { catalogId: 2 }, { catalogId: 20 }],
    mandate: { status: "signed", expiresAt: "2030-10-15" },
    mynaStatus: "registered", mynaLastCheck: "2026-03-02", riskScore: 35 },
  { id: 2, name: "佐藤 幸子", age: 68, status: "active", email: "sato@example.com", phone: "080-9876-5432",
    delegateName: "山田法律事務所", delegateType: "lawyer",
    saas: [{ catalogId: 6 }, { catalogId: 17 }],
    mandate: { status: "pending", expiresAt: null },
    mynaStatus: "not_registered", mynaLastCheck: null, riskScore: 72 },
  { id: 3, name: "鈴木 正一", age: 55, status: "watching", email: "suzuki@example.com", phone: "070-1111-2222",
    delegateName: "鈴木 次郎（長男）", delegateType: "family",
    saas: [{ catalogId: 10 }, { catalogId: 13 }],
    mandate: { status: "signed", expiresAt: "2031-01-10" },
    mynaStatus: "registered", mynaLastCheck: "2026-03-02", riskScore: 18 },
];

const SCOPE_OPTIONS = [
  { id: "cancel_saas",    label: "サブスクリプション解約",       desc: "登録済みSaaSの解約手続き代行" },
  { id: "delete_sns",     label: "SNSアカウント削除",             desc: "X, Instagram, Facebook等の削除" },
  { id: "delete_cloud",   label: "クラウドデータ削除",            desc: "Google Drive, iCloud等のデータ消去" },
  { id: "inherit_assets", label: "デジタル資産の引き継ぎ",        desc: "暗号資産・ポイント等の相続手続き" },
  { id: "cancel_banking", label: "ネットバンキング解約",          desc: "ネット銀行・証券口座の解約" },
];

const ESIGN_SERVICES = [
  { id: "cloudsign", name: "クラウドサイン", color: "#0096D6", logo: "☁️",
    desc: "弁護士ドットコム提供。法的効力あり・電子署名法準拠", fee: "1件あたり¥110",
    steps: ["PDFをアップロード", "署名者にメール通知", "ブラウザで電子署名", "締結完了・PDF保存"] },
  { id: "gmosign",   name: "GMOサイン",     color: "#E83929", logo: "🔏",
    desc: "GMOグループ提供。実印レベルの電子署名対応",         fee: "月額¥9,680〜",
    steps: ["テンプレートを設定", "署名依頼をメール送信", "本人確認後に電子署名", "タイムスタンプ付きで締結"] },
];


// ─── DESIGN TOKENS (LifeFlow Light Theme) ────────────────────────
const C = {
  // Brand greens
  brand:        "#2D7D46",   // メインブランドグリーン
  brandLight:   "#3A9D5C",   // ライトグリーン
  brandPale:    "#EBF5EE",   // 薄いグリーン背景
  brandBorder:  "#C0DEC8",   // グリーンボーダー
  // Backgrounds
  bgPage:       "#F5FAF6",   // ページ背景（グリーンティント白）
  bgCard:       "#FFFFFF",   // カード背景
  bgSidebar:    "#F0F7F2",   // サイドバー
  bgInput:      "#F8FBF9",   // インプット背景
  bgHover:      "#EBF5EE",   // ホバー
  bgActiveNav:  "#D6EED D",  // アクティブナビ ← fixed below
  // Text
  textPrimary:  "#1A2E1A",   // メインテキスト（WCAG AA）
  textSecond:   "#4A5E4A",   // セカンダリテキスト
  textMuted:    "#7A947A",   // ミュート
  textDisabled: "#B0C4B0",   // 無効
  // Borders
  border:       "#D4E8D8",   // 通常ボーダー
  borderStrong: "#A8CEAF",   // 強調ボーダー
  // Status colors (lightened for white bg)
  green:  "#1E7A3A",
  yellow: "#8A6800",
  red:    "#C0392B",
  blue:   "#1565C0",
  purple: "#7B2FBE",
  gray:   "#607060",
};
const STATUS_CFG = {
  active:        { bg: "#D6F0DE", color: "#1E7A3A", label: "契約中" },
  cancelled:     { bg: "#EEEEEE", color: "#607060", label: "解約済" },
  watching:      { bg: "#FFF3CD", color: "#8A6800", label: "経過観察" },
  // mandate statuses
  draft:         { bg: "#E8EDF5", color: "#3A5A8A", label: "下書き",   icon: "✏️" },
  pending:       { bg: "#FDECEA", color: "#C0392B", label: "未署名",   icon: "⏳" },
  sent:          { bg: "#E3F0FF", color: "#1565C0", label: "送信済み", icon: "📤" },
  signed:        { bg: "#D6F0DE", color: "#1E7A3A", label: "署名済み", icon: "✅" },
  expired:       { bg: "#FDECEA", color: "#C0392B", label: "期限切れ", icon: "⚠️" },
  // myna
  registered:    { bg: "#E3F0FF", color: "#1565C0", label: "連携済" },
  not_registered:{ bg: "#FDECEA", color: "#C0392B", label: "未連携" },
  detected:      { bg: "#FDECEA", color: "#C0392B", label: "⚠️ 逝去検知" },
};

const uid  = () => `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
const fmt  = (n) => `¥${Number(n || 0).toLocaleString()}`;
const fmtD = (d) => d ? new Date(d).toLocaleDateString("ja-JP") : "—";

// ─── PRIMITIVE UI ────────────────────────────────────────────────
const Badge = ({ status }) => {
  const s = STATUS_CFG[status] || { bg: "#33333350", color: "#4A5E4A", label: status, icon: "" };
  return <span style={{ background: s.bg, color: s.color, fontSize: "10px", fontWeight: "700", padding: "2px 8px", borderRadius: "99px", whiteSpace: "nowrap" }}>{s.icon ? `${s.icon} ` : ""}{s.label}</span>;
};
const Btn = ({ children, color = "#2D7D46", onClick, small, outline, disabled, style = {} }) => (
  <button onClick={onClick} disabled={disabled} style={{
    background: outline ? "transparent" : disabled ? "#D4E8D8" : color,
    border: `1.5px solid ${disabled ? "#B0C4B0" : color}`,
    color: disabled ? "#B0C4B0" : outline ? color : "#1A2E1A",
    borderRadius: "8px", cursor: disabled ? "not-allowed" : "pointer", fontFamily: "inherit",
    fontSize: small ? "11px" : "12px", fontWeight: "700",
    padding: small ? "4px 10px" : "7px 16px", transition: "all 0.15s", ...style,
  }}>{children}</button>
);
const Card = ({ children, style = {} }) => (
  <div style={{ background: "#FFFFFF", border: "1px solid #D4E8D8", borderRadius: "14px", padding: "18px", boxShadow: "0 1px 3px rgba(45,125,70,0.07)", ...style }}>{children}</div>
);
const Lbl = ({ children }) => <div style={{ fontSize: "10px", color: "#4A5E4A", marginBottom: "4px", fontWeight: "600" }}>{children}</div>;
const Inp = ({ value, onChange, placeholder, type = "text", style = {} }) => (
  <input type={type} value={value || ""} onChange={onChange} placeholder={placeholder}
    style={{ width: "100%", background: "#F8FBF9", border: "1px solid #C0DEC8", borderRadius: "8px", color: "#1A2E1A", fontSize: "12px", padding: "8px 10px", boxSizing: "border-box", fontFamily: "inherit", outline: "none", ...style }} />
);
const Sel = ({ value, onChange, children }) => (
  <select value={value || ""} onChange={onChange}
    style={{ width: "100%", background: "#F8FBF9", border: "1px solid #C0DEC8", borderRadius: "8px", color: "#1A2E1A", fontSize: "12px", padding: "8px 10px", fontFamily: "inherit" }}>
    {children}
  </select>
);
const RiskBar = ({ score }) => {
  const color = score >= 70 ? "#C0392B" : score >= 40 ? "#8A6800" : "#1E7A3A";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <div style={{ flex: 1, height: "5px", background: "#ffffff15", borderRadius: "99px", overflow: "hidden" }}>
        <div style={{ width: `${score}%`, height: "100%", background: color, borderRadius: "99px" }} />
      </div>
      <span style={{ fontSize: "10px", color, fontWeight: "700", minWidth: "24px", filter: "brightness(0.8)" }}>{score}</span>
    </div>
  );
};

// ─── PDF GENERATION ──────────────────────────────────────────────
function generateMandatePDF(mandate) {
  const totalMonthly = (mandate.saasList || []).reduce((a, s) => a + Number(s.price || 0), 0);
  const esvc = ESIGN_SERVICES.find(s => s.id === mandate.esignService);
  const now = new Date();

  const html = `<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8">
<style>
  @page { size: A4; margin: 18mm 20mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Hiragino Mincho ProN','Yu Mincho','MS Mincho',serif; font-size: 10pt; color: #111; line-height: 1.8; }
  .hdr { background:#1E5C30; color:#FFFFFF; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; margin-bottom:7mm; }
  .hdr-title { font-family:'Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif; font-size:14pt; font-weight:900; }
  .hdr-sub { font-size:8.5pt; color:#a0c4ff; }
  .doc-title { text-align:center; font-family:'Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif; font-size:20pt; color:#1E5C30; margin:5mm 0 2mm; }
  .doc-sub { text-align:center; color:#666; font-size:9pt; margin-bottom:3mm; }
  hr.thick { border:none; border-top:1.5px solid #2d6fc4; margin:2mm 0 5mm; }
  hr.thin  { border:none; border-top:0.5px solid #ccc; margin:4mm 0; }
  .meta { display:flex; border:0.5px solid #b0c4de; }
  .meta div { flex:1; background:#e8f0fb; padding:5px 10px; font-size:8.5pt; color:#444; text-align:center; border-right:0.5px solid #b0c4de; }
  .meta div:last-child { border-right:none; }
  .sec-hdr { background:#1a4a8a; color:#fff; font-family:'Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif; font-size:10pt; padding:5px 12px; margin:6mm 0 3mm; }
  table.info { width:100%; border-collapse:collapse; }
  table.info td { border:0.5px solid #b0c4de; padding:5px 8px; font-size:10pt; vertical-align:middle; }
  table.info .l { background:#f5f7fa; color:#666; width:34mm; font-size:9pt; font-family:'Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif; }
  table.saas { width:100%; border-collapse:collapse; }
  table.saas th { background:#e8f0fb; border:0.5px solid #b0c4de; padding:5px 8px; font-size:9pt; font-family:'Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif; }
  table.saas td { border:0.5px solid #b0c4de; padding:5px 8px; font-size:9pt; }
  table.saas tr:nth-child(even) td { background:#f5f7fa; }
  table.saas .total td { font-weight:900; background:#e8f0fb !important; color:#1E5C30; }
  .notice { background:#f5f0ff; border:1px solid #7c3aed; padding:7px 12px; font-size:8.5pt; color:#5b21b6; margin:5mm 0; line-height:1.6; }
  .sign-row { display:flex; border:0.7px solid #b0c4de; margin-top:5mm; }
  .sign-box { flex:1; padding:10px 14px; min-height:22mm; border-right:0.5px solid #b0c4de; background:#f5f7fa; }
  .sign-box:last-child { border-right:none; }
  .sign-lbl { font-family:'Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif; font-size:8.5pt; color:#666; text-align:center; margin-bottom:3mm; }
  .sign-name { font-size:11pt; font-weight:900; color:#1E5C30; text-align:center; margin-bottom:12mm; }
  .sign-hint { font-size:7.5pt; color:#999; text-align:center; }
  .date-row { display:flex; justify-content:space-around; margin-top:4mm; font-size:10pt; }
  .esign-badge { display:inline-block; padding:2px 8px; border-radius:4px; font-size:8pt; font-weight:700; border:1px solid; }
  footer { text-align:center; color:#999; font-size:7.5pt; margin-top:6mm; border-top:0.5px solid #ddd; padding-top:2mm; }
  p.body { font-size:10pt; margin:0 0 3mm; }
  .scope-item { padding:1px 0; font-size:10pt; }
</style></head><body>

<div class="hdr">
  <div class="hdr-title">LifeFlow</div>
  <div class="hdr-sub">デジタル終活管理サービス${esvc ? ` · ${esvc.logo} ${esvc.name}連携` : ""}</div>
</div>

<div class="doc-title">デジタル資産解約委任状</div>
<div class="doc-sub">Digital Asset Cancellation Power of Attorney</div>
<hr class="thick">

<div class="meta">
  <div>作成日：${now.toLocaleDateString("ja-JP")}</div>
  <div>文書番号：SL-${now.getTime().toString().slice(-8)}</div>
  <div>有効期限：${mandate.expiresAt || "署名日より5年間"}</div>
  ${esvc ? `<div>${esvc.logo} <span class="esign-badge" style="color:${esvc.color};border-color:${esvc.color}">${esvc.name}連携</span></div>` : ""}
</div>

<div class="sec-hdr">第1条　委任者（本人）</div>
<table class="info">
  <tr><td class="l">氏名</td><td>${mandate.clientName || ""}</td><td class="l">生年月日</td><td>${mandate.birthDate || ""}</td></tr>
  <tr><td class="l">住所</td><td colspan="3">${mandate.address || ""}</td></tr>
  <tr><td class="l">電話番号</td><td>${mandate.phone || ""}</td><td class="l">メールアドレス</td><td>${mandate.email || ""}</td></tr>
</table>

<div class="sec-hdr">第2条　受任者（代理人）</div>
<table class="info">
  <tr><td class="l">氏名</td><td>${mandate.delegateName || ""}</td><td class="l">続柄・立場</td><td>${mandate.delegateRelation || ""}</td></tr>
  <tr><td class="l">電話番号</td><td>${mandate.delegatePhone || ""}</td><td class="l">メールアドレス</td><td>${mandate.delegateEmail || ""}</td></tr>
</table>

<div class="sec-hdr">第3条　委任の範囲</div>
<p class="body">委任者は受任者に対し、委任者の死亡または判断能力が著しく低下した場合に、以下の事項を委任する。</p>
${(mandate.scope || []).map((s, i) => `<div class="scope-item">　（${i + 1}）${s}</div>`).join("")}

${(mandate.saasList || []).length > 0 ? `
<div class="sec-hdr">第4条　対象サブスクリプションサービス一覧</div>
<p class="body">委任者が現在契約中のサブスクリプションサービスは以下のとおりである（月額合計：${fmt(totalMonthly)}）。</p>
<table class="saas">
  <tr><th>サービス名</th><th>カテゴリ</th><th>月額料金</th><th>解約方法</th></tr>
  ${(mandate.saasList || []).map(s => `<tr><td>${s.logo || ""} ${s.name}</td><td>${s.category}</td><td>${fmt(s.price)}/月</td><td>${s.cancelMethod}</td></tr>`).join("")}
  <tr class="total"><td colspan="2"><strong>合計</strong></td><td><strong>${fmt(totalMonthly)}/月</strong></td><td></td></tr>
</table>` : ""}

<div class="sec-hdr">第5条　発動条件</div>
<p class="body">本委任状は以下の条件が満たされた場合に効力を生じる。</p>
<p class="body" style="margin-left:8mm">${mandate.trigger || "デジタル逝去判定（マイナンバーカード電子証明書の失効検知）または死亡診断書の提出による逝去確認がなされた場合"}</p>

<div class="sec-hdr">第6条　その他の定め</div>
<div class="scope-item">・ 受任者は、委任者の利益のために誠実に委任事務を処理しなければならない。</div>
<div class="scope-item">・ 受任者は、委任事務の処理に際して取得した情報を、第三者に開示または漏洩してはならない。</div>
<div class="scope-item">・ 本委任状の有効期間は署名日より5年間とし、更新は双方の合意により行う。</div>

<div class="notice">【重要事項】本委任状はLifeFlowデジタル終活管理サービスを通じて作成されたものです。マイナンバーカードによる本人確認または公証人による認証を経ることで、法的有効性がより確実になります。詳細は担当の弁護士・司法書士にご確認ください。${esvc ? `　※本文書は${esvc.name}による電子署名付与を予定しています。` : ""}</div>

<hr class="thin">
<div style="text-align:center;font-family:'Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif;font-size:11pt;color:#1E5C30;margin:4mm 0;">署　名　欄</div>
<div class="sign-row">
  <div class="sign-box"><div class="sign-lbl">委任者（本人）署名</div><div class="sign-name">${mandate.clientName || ""}</div><div class="sign-hint">（署名または記名押印）</div></div>
  <div class="sign-box"><div class="sign-lbl">受任者（代理人）署名</div><div class="sign-name">${mandate.delegateName || ""}</div><div class="sign-hint">（署名または記名押印）</div></div>
</div>
<div class="date-row"><div>署名日：　　　　年　　月　　日</div><div>署名日：　　　　年　　月　　日</div></div>

<footer>LifeFlow デジタル終活管理サービス　|　作成日時: ${now.toLocaleString("ja-JP")}　|　このPDFはLifeFlowシステムにより自動生成されました</footer>
</body></html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url  = URL.createObjectURL(blob);
  const win  = window.open(url, "_blank");
  if (win) win.addEventListener("load", () => { setTimeout(() => { win.print(); URL.revokeObjectURL(url); }, 400); });
}

// ─── SaaS CATALOG COMPONENT ──────────────────────────────────────
function SaasCatalog({ catalog, onSelect, selectedIds = [] }) {
  const [search, setSearch] = useState("");
  const [cat, setCat]       = useState("すべて");

  const filtered = useMemo(() => catalog.filter(s =>
    (cat === "すべて" || s.category === cat) &&
    s.name.toLowerCase().includes(search.toLowerCase())
  ), [catalog, cat, search]);

  return (
    <div>
      <div style={{ position: "relative", marginBottom: "10px" }}>
        <span style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "#4A5E4A" }}>🔍</span>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="サービス名で検索..."
          style={{ width: "100%", background: "#EBF5EE", border: "1px solid #C0DEC8", borderRadius: "8px", color: "#1A2E1A", fontSize: "12px", padding: "8px 10px 8px 30px", boxSizing: "border-box", fontFamily: "inherit" }} />
      </div>
      <div style={{ display: "flex", gap: "5px", flexWrap: "wrap", marginBottom: "10px" }}>
        {ALL_CATEGORIES.map(c => (
          <button key={c} onClick={() => setCat(c)} style={{
            padding: "3px 10px", borderRadius: "99px", border: "none", cursor: "pointer",
            background: cat === c ? "#2D7D46" : "#E8F3EB",
            color: cat === c ? "#FFFFFF" : "#607060", fontSize: "11px", fontWeight: "700", fontFamily: "inherit",
          }}>{c}</button>
        ))}
      </div>
      <div style={{ fontSize: "11px", color: "#4A5E4A", marginBottom: "8px" }}>{filtered.length}件のサービス</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", maxHeight: "340px", overflowY: "auto" }}>
        {filtered.map(s => {
          const sel = selectedIds.includes(s.id);
          return (
            <div key={s.id} onClick={() => onSelect && onSelect(s)} style={{
              padding: "11px", borderRadius: "10px", cursor: onSelect ? "pointer" : "default",
              background: sel ? "#EBF5EE" : "#FFFFFF",
              border: `1px solid ${sel ? "#2D7D46" : "#D4E8D8"}`,
              transition: "all 0.15s",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "5px" }}>
                <span style={{ fontSize: "17px" }}>{s.logo}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "12px", fontWeight: "700", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</div>
                  <div style={{ fontSize: "9px", color: "#4A5E4A" }}>{s.category}</div>
                </div>
                {sel && <span style={{ color: "#2D7D46", fontSize: "11px" }}>✓</span>}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "12px", fontWeight: "800", color: "#1E7A3A" }}>{fmt(s.price)}<span style={{ fontSize: "9px", color: "#4A5E4A" }}>/月</span></span>
                <span style={{ fontSize: "9px", color: s.cancelMethod === "Web" ? "#1E7A3A" : s.cancelMethod === "電話" ? "#8A6800" : "#7A947A", background: "#EBF5EE", borderRadius: "4px", padding: "1px 5px" }}>{s.cancelMethod}</span>
              </div>
              {s.verified && <div style={{ fontSize: "9px", color: "#2D7D46", marginTop: "3px" }}>✓ 解約手順確認済</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── ADMIN CATALOG ────────────────────────────────────────────────
function AdminCatalog({ catalog, onCatalogUpdate }) {
  const [showForm, setShowForm]     = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm]             = useState({ name: "", price: "", category: "動画", cancelMethod: "Web", logo: "🔧", url: "" });
  const [deleteCfm, setDeleteCfm]   = useState(null);

  const openAdd  = () => { setForm({ name: "", price: "", category: "動画", cancelMethod: "Web", logo: "🔧", url: "" }); setEditTarget(null); setShowForm(true); };
  const openEdit = (s) => { setForm({ ...s, price: String(s.price) }); setEditTarget(s.id); setShowForm(true); };
  const saveForm = () => {
    if (!form.name || !form.price) return;
    const entry = { ...form, price: parseInt(form.price), verified: false };
    onCatalogUpdate(editTarget ? catalog.map(s => s.id === editTarget ? { ...s, ...entry } : s) : [...catalog, { ...entry, id: Date.now() }]);
    setShowForm(false);
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <div style={{ fontSize: "20px", fontWeight: "900" }}>SaaSカタログ管理</div>
          <div style={{ fontSize: "12px", color: "#4A5E4A", marginTop: "2px" }}>サービス提供者として登録・編集できるマスターカタログ</div>
        </div>
        <Btn onClick={openAdd}>＋ 新規サービス追加</Btn>
      </div>

      {showForm && (
        <Card style={{ marginBottom: "16px", borderColor: "#2D7D46" }}>
          <div style={{ fontSize: "13px", fontWeight: "800", color: "#1565C0", marginBottom: "14px" }}>
            {editTarget ? "✏️ サービスを編集" : "＋ 新規サービスを追加"}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 0.5fr", gap: "10px", marginBottom: "12px" }}>
            {[{ label: "サービス名 *", key: "name", ph: "Netflix" }, { label: "月額(円) *", key: "price", ph: "1490" }, { label: "解約URL", key: "url", ph: "https://..." }].map(({ label, key, ph }) => (
              <div key={key}><div style={{ fontSize: "10px", color: "#4A5E4A", marginBottom: "4px" }}>{label}</div>
                <input value={form[key]} placeholder={ph} onChange={e => setForm({ ...form, [key]: e.target.value })}
                  style={{ width: "100%", background: "#EBF5EE", border: "1px solid #C0DEC8", borderRadius: "6px", color: "#1A2E1A", fontSize: "12px", padding: "6px 8px", boxSizing: "border-box", fontFamily: "inherit" }} /></div>
            ))}
            {[{ label: "カテゴリ", key: "category", opts: ALL_CATEGORIES.filter(c => c !== "すべて") }, { label: "解約方法", key: "cancelMethod", opts: ["Web", "電話", "メール", "設定アプリ", "郵送"] }].map(({ label, key, opts }) => (
              <div key={key}><div style={{ fontSize: "10px", color: "#4A5E4A", marginBottom: "4px" }}>{label}</div>
                <select value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}
                  style={{ width: "100%", background: "#F8FBF9", border: "1px solid #C0DEC8", borderRadius: "6px", color: "#1A2E1A", fontSize: "12px", padding: "6px 8px", fontFamily: "inherit" }}>
                  {opts.map(o => <option key={o}>{o}</option>)}</select></div>
            ))}
            <div><div style={{ fontSize: "10px", color: "#4A5E4A", marginBottom: "4px" }}>アイコン</div>
              <input value={form.logo} onChange={e => setForm({ ...form, logo: e.target.value })}
                style={{ width: "100%", background: "#EBF5EE", border: "1px solid #C0DEC8", borderRadius: "6px", color: "#1A2E1A", fontSize: "20px", padding: "4px 6px", boxSizing: "border-box", textAlign: "center" }} /></div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <Btn onClick={saveForm}>{editTarget ? "更新する" : "追加する"}</Btn>
            <Btn outline color="#607060" onClick={() => setShowForm(false)}>キャンセル</Btn>
          </div>
        </Card>
      )}

      <SaasCatalog catalog={catalog} />

      <div style={{ marginTop: "20px" }}>
        <div style={{ fontSize: "13px", fontWeight: "800", marginBottom: "10px" }}>全サービス一覧（管理テーブル）</div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
            <thead><tr style={{ borderBottom: "1px solid #D0E8D4" }}>
              {["", "サービス名", "カテゴリ", "月額", "解約方法", "確認済", "操作"].map(h => (
                <th key={h} style={{ textAlign: "left", padding: "8px 10px", color: "#4A5E4A", fontWeight: "700" }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>{catalog.map(s => (
              <tr key={s.id} style={{ borderBottom: "1px solid #F2F7F3" }}>
                <td style={{ padding: "8px 10px", fontSize: "16px" }}>{s.logo}</td>
                <td style={{ padding: "8px 10px", fontWeight: "700" }}>{s.name}</td>
                <td style={{ padding: "8px 10px" }}><span style={{ background: "#EBF5EE", borderRadius: "4px", padding: "2px 6px", color: "#607060" }}>{s.category}</span></td>
                <td style={{ padding: "8px 10px", color: "#1E7A3A", fontWeight: "700" }}>{fmt(s.price)}</td>
                <td style={{ padding: "8px 10px", color: s.cancelMethod === "Web" ? "#1E7A3A" : s.cancelMethod === "電話" ? "#8A6800" : "#7A947A" }}>{s.cancelMethod}</td>
                <td style={{ padding: "8px 10px" }}>{s.verified ? <span style={{ color: "#2D7D46" }}>✓</span> : <span style={{ color: "#607060" }}>—</span>}</td>
                <td style={{ padding: "8px 10px" }}><div style={{ display: "flex", gap: "6px" }}>
                  <Btn small outline color="#2D7D46" onClick={() => openEdit(s)}>編集</Btn>
                  <Btn small outline color="#C0392B" onClick={() => setDeleteCfm(s.id)}>削除</Btn>
                </div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>

      {deleteCfm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(26,46,26,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <Card style={{ maxWidth: "320px", borderColor: "rgba(255,107,107,0.4)" }}>
            <div style={{ fontSize: "15px", fontWeight: "800", color: "#C0392B", marginBottom: "8px" }}>削除の確認</div>
            <div style={{ fontSize: "12px", color: "#3A4E3A", marginBottom: "16px" }}>「{catalog.find(s => s.id === deleteCfm)?.name}」をカタログから削除します。</div>
            <div style={{ display: "flex", gap: "8px" }}>
              <Btn color="#C0392B" onClick={() => { onCatalogUpdate(catalog.filter(s => s.id !== deleteCfm)); setDeleteCfm(null); }}>削除する</Btn>
              <Btn outline color="#607060" onClick={() => setDeleteCfm(null)}>戻る</Btn>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ─── DEATH DETECTION ─────────────────────────────────────────────
function DeathDetection({ clients }) {
  const [confirmed, setConfirmed] = useState({});
  const alerts = [{ clientId: 2, name: "佐藤 幸子", detectedAt: "2026-03-01 09:14" }];
  const registered    = clients.filter(c => c.mynaStatus === "registered");
  const notRegistered = clients.filter(c => c.mynaStatus !== "registered");

  return (
    <div>
      <div style={{ fontSize: "20px", fontWeight: "900", marginBottom: "4px" }}>デジタル逝去判定</div>
      <div style={{ fontSize: "12px", color: "#4A5E4A", marginBottom: "20px" }}>マイナンバーカード連携による自動死亡検知 · Powered by myJPKI（myFintech社）</div>

      <Card style={{ marginBottom: "16px", background: "#EBF5EE", borderColor: "#C0DEC8" }}>
        <div style={{ fontSize: "12px", fontWeight: "800", color: "#1565C0", marginBottom: "12px" }}>🔬 仕組みの概要</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "12px" }}>
          {[
            { step: "①", title: "マイナ本人確認",     desc: "顧客がマイナンバーカードで本人認証（マイナンバー自体は不取得）",               color: "#1565C0" },
            { step: "②", title: "日次電子証明書検証", desc: "myJPKI APIでカードの電子証明書の有効性を毎日自動チェック",                    color: "#7B2FBE" },
            { step: "③", title: "失効検知＆通知",     desc: "死亡届受理で証明書が自動失効→管理者（弁護士/家族）に確認依頼を自動送信",   color: "#8A6800" },
            { step: "④", title: "逝去確定＆解約実行", desc: "管理者がFace IDで電子署名し逝去確定→登録SaaSの解約フローを自動起動",        color: "#C0392B" },
          ].map(({ step, title, desc, color }) => (
            <div key={step} style={{ background: "#F8FBF9", borderRadius: "10px", padding: "12px", borderTop: `3px solid ${color}` }}>
              <div style={{ fontSize: "16px", fontWeight: "900", color, marginBottom: "4px" }}>{step}</div>
              <div style={{ fontSize: "12px", fontWeight: "800", marginBottom: "4px" }}>{title}</div>
              <div style={{ fontSize: "10px", color: "#607060", lineHeight: "1.6" }}>{desc}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: "10px", color: "#4A5E4A", marginTop: "10px", padding: "8px", background: "#E0E8E0", borderRadius: "6px" }}>
          ⚠️ 本番実装時はmyFintech社「現況確認サービス（myJPKI）」および「my電子証明書サービス」との正式API契約が必要です。
        </div>
      </Card>

      {alerts.length > 0 && (
        <Card style={{ marginBottom: "16px", borderColor: "rgba(255,107,107,0.5)", background: "rgba(255,107,107,0.05)" }}>
          <div style={{ fontSize: "13px", fontWeight: "800", color: "#C0392B", marginBottom: "12px" }}>🚨 逝去検知アラート</div>
          {alerts.map(a => (
            <div key={a.clientId} style={{ background: "rgba(255,107,107,0.1)", borderRadius: "10px", padding: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                <div><div style={{ fontSize: "14px", fontWeight: "900" }}>{a.name}</div>
                  <div style={{ fontSize: "10px", color: "#C0392B", marginTop: "2px" }}>電子証明書失効検知: {a.detectedAt}</div></div>
                <Badge status="detected" />
              </div>
              <div style={{ fontSize: "11px", color: "#3A4E3A", marginBottom: "12px", lineHeight: "1.7" }}>
                マイナンバーカードの電子証明書が失効しました。最終確認として管理者によるFace ID電子署名が必要です。
              </div>
              {!confirmed[a.clientId]
                ? <div style={{ display: "flex", gap: "8px" }}>
                    <Btn color="#C0392B" onClick={() => setConfirmed({ ...confirmed, [a.clientId]: true })}>Face IDで逝去を確定する</Btn>
                    <Btn outline color="#607060">詳細を確認</Btn>
                  </div>
                : <div style={{ background: "rgba(255,107,107,0.2)", borderRadius: "8px", padding: "10px", fontSize: "12px", color: "#C0392B" }}>✓ 逝去確定済み — SaaS自動解約フローが起動されました</div>}
            </div>
          ))}
        </Card>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
        <Card>
          <div style={{ fontSize: "12px", fontWeight: "800", color: "#1565C0", marginBottom: "10px" }}>✅ マイナ連携済 ({registered.length}名)</div>
          {registered.map(c => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px", background: "rgba(45,125,70,0.08)", borderRadius: "8px", marginBottom: "6px" }}>
              <span style={{ fontSize: "18px" }}>🪪</span>
              <div style={{ flex: 1 }}><div style={{ fontSize: "12px", fontWeight: "700" }}>{c.name}</div><div style={{ fontSize: "10px", color: "#4A5E4A" }}>最終確認: {c.mynaLastCheck}</div></div>
              <span style={{ fontSize: "10px", color: "#1565C0", fontWeight: "700" }}>監視中</span>
            </div>
          ))}
        </Card>
        <Card>
          <div style={{ fontSize: "12px", fontWeight: "800", color: "#C0392B", marginBottom: "10px" }}>⚠️ 未連携（要案内） ({notRegistered.length}名)</div>
          {notRegistered.map(c => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px", background: "#FDF2F2", borderRadius: "8px", marginBottom: "6px" }}>
              <span style={{ fontSize: "18px" }}>❓</span>
              <div style={{ flex: 1 }}><div style={{ fontSize: "12px", fontWeight: "700" }}>{c.name}</div><div style={{ fontSize: "10px", color: "#4A5E4A" }}>代替: 書類提出による逝去判定</div></div>
              <Btn small color="#C0392B">案内送信</Btn>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────
function Dashboard({ clients, catalog, mandates, wills, tasks, onSelectClient }) {
  const allSaas      = clients.flatMap(c => c.saas.map(s => catalog.find(cat => cat.id === s.catalogId)).filter(Boolean));
  const totalMonthly = allSaas.reduce((a, s) => a + s.price, 0);
  const mynaCount    = clients.filter(c => c.mynaStatus === "registered").length;
  const signedM      = mandates.filter(m => m.status === "signed").length;
  const pendingTasks = tasks.filter(t => !t.done);
  const overdueTasks = pendingTasks.filter(t => t.due && new Date(t.due) < new Date());
  const completedW   = wills.filter(w => w.status === "completed").length;

  return (
    <div>
      <div style={{ fontSize: "20px", fontWeight: "900", marginBottom: "4px" }}>ダッシュボード</div>
      <div style={{ fontSize: "12px", color: "#4A5E4A", marginBottom: "20px" }}>2026年3月2日現在</div>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "12px", marginBottom: "20px" }}>
        {[
          { label: "管理顧客数",    value: clients.length,                                     unit: "名",  color: "#2D7D46" },
          { label: "月額合計",      value: fmt(totalMonthly),                                  unit: "/月", color: "#1E7A3A" },
          { label: "委任状（署名済）", value: `${signedM} / ${mandates.length}`,                unit: "件",  color: signedM > 0 ? "#1E7A3A" : "#607060" },
          { label: "未完了タスク",  value: pendingTasks.length,                                unit: "件",  color: overdueTasks.length > 0 ? "#C0392B" : pendingTasks.length > 0 ? "#8A6800" : "#1E7A3A" },
        ].map(({ label, value, unit, color }) => (
          <Card key={label} style={{ textAlign: "center" }}>
            <div style={{ fontSize: "11px", color: "#4A5E4A", marginBottom: "6px" }}>{label}</div>
            <div style={{ fontSize: "22px", fontWeight: "900", color }}>{value}<span style={{ fontSize: "11px", color: "#4A5E4A", marginLeft: "3px" }}>{unit}</span></div>
          </Card>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "14px" }}>
        {/* 顧客一覧 */}
        <Card>
          <div style={{ fontSize: "13px", fontWeight: "800", marginBottom: "14px" }}>顧客一覧</div>
          {clients.map(c => {
            const cSaas    = c.saas.map(s => catalog.find(cat => cat.id === s.catalogId)).filter(Boolean);
            const monthly  = cSaas.reduce((a, s) => a + s.price, 0);
            const cMandate = mandates.find(m => m.clientId === c.id);
            const mStatus  = cMandate ? cMandate.status : c.mandate.status;
            const cPending = tasks.filter(t => t.clientId === c.id && !t.done).length;
            return (
              <div key={c.id} onClick={() => onSelectClient(c)} style={{
                display: "flex", alignItems: "center", gap: "12px", padding: "10px", borderRadius: "10px",
                marginBottom: "6px", background: "#F5FAF6", border: "1px solid transparent",
                cursor: "pointer", transition: "all 0.15s",
              }}
                onMouseEnter={e => e.currentTarget.style.borderColor = "#2D7D46"}
                onMouseLeave={e => e.currentTarget.style.borderColor = "transparent"}
              >
                <div style={{ width: "38px", height: "38px", borderRadius: "50%", background: `hsl(${c.id * 80},50%,30%)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", fontWeight: "800", flexShrink: 0 }}>{c.name[0]}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "3px", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "13px", fontWeight: "700" }}>{c.name}</span>
                    <span style={{ fontSize: "10px", color: "#4A5E4A" }}>{c.age}歳</span>
                    <Badge status={mStatus} />
                    <Badge status={c.mynaStatus} />
                    {cPending > 0 && <span style={{ fontSize: "9px", background: "#FF6B6B20", color: "#C0392B", borderRadius: "99px", padding: "1px 7px", fontWeight: "700" }}>⏰ {cPending}件</span>}
                  </div>
                  <div style={{ fontSize: "10px", color: "#4A5E4A", marginBottom: "3px" }}>SaaS {cSaas.length}件 · {fmt(monthly)}/月</div>
                  <RiskBar score={c.riskScore} />
                </div>
              </div>
            );
          })}
        </Card>

        {/* 右カラム: タスク + 遺言状サマリー */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {/* 期限切れタスクアラート */}
          {overdueTasks.length > 0 && (
            <Card style={{ borderColor: "rgba(255,107,107,0.4)", background: "rgba(255,107,107,0.04)" }}>
              <div style={{ fontSize: "12px", fontWeight: "800", color: "#C0392B", marginBottom: "10px" }}>⚠️ 期限切れタスク ({overdueTasks.length}件)</div>
              {overdueTasks.slice(0, 3).map(t => {
                const c = clients.find(cl => cl.id === t.clientId);
                return (
                  <div key={t.id} style={{ padding: "7px 10px", background: "rgba(255,107,107,0.08)", borderRadius: "7px", marginBottom: "5px" }}>
                    <div style={{ fontSize: "11px", fontWeight: "700" }}>{t.title}</div>
                    <div style={{ fontSize: "10px", color: "#C0392B" }}>{c?.name} · 期限: {t.due}</div>
                  </div>
                );
              })}
            </Card>
          )}

          {/* 未完了タスク一覧 */}
          <Card>
            <div style={{ fontSize: "12px", fontWeight: "800", marginBottom: "10px" }}>📋 未完了タスク</div>
            {pendingTasks.length === 0
              ? <div style={{ fontSize: "12px", color: "#4A5E4A" }}>すべて完了しています 🎉</div>
              : pendingTasks.slice(0, 5).map(t => {
                  const c    = clients.find(cl => cl.id === t.clientId);
                  const cat  = TASK_CATEGORIES.find(tc => tc.id === t.category);
                  const over = t.due && new Date(t.due) < new Date();
                  return (
                    <div key={t.id} style={{ padding: "8px 10px", background: "#F5FAF6", borderRadius: "8px", marginBottom: "5px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "2px" }}>
                        <span style={{ fontSize: "11px" }}>{cat?.icon || "📌"}</span>
                        <div style={{ fontSize: "11px", fontWeight: "700", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</div>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px" }}>
                        <span style={{ color: "#4A5E4A" }}>{c?.name}</span>
                        {t.due && <span style={{ color: over ? "#C0392B" : "#8A6800", fontWeight: "700" }}>{over ? "⚠️ " : ""}{t.due}</span>}
                      </div>
                    </div>
                  );
                })
            }
            {pendingTasks.length > 5 && <div style={{ fontSize: "10px", color: "#4A5E4A", textAlign: "center", marginTop: "6px" }}>他 {pendingTasks.length - 5} 件...</div>}
          </Card>

          {/* 遺言状サマリー */}
          <Card>
            <div style={{ fontSize: "12px", fontWeight: "800", marginBottom: "10px" }}>📜 遺言状サマリー</div>
            {[
              { l: "作成済み",   v: wills.filter(w => w.status !== "none" && w.status !== undefined).length, c: "#7B2FBE" },
              { l: "完成・認証", v: completedW,                                                               c: "#1E7A3A" },
              { l: "未作成",     v: clients.length - wills.filter(w => w.clientId).length,                  c: "#607060" },
            ].map(({ l, v, c }) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 8px", borderRadius: "6px", marginBottom: "4px", background: "#F5FAF6" }}>
                <span style={{ fontSize: "11px", color: "#4A5E4A" }}>{l}</span>
                <span style={{ fontSize: "14px", fontWeight: "800", color: c }}>{v}</span>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─── MANDATE FORM MODAL ──────────────────────────────────────────
function MandateFormModal({ initial, onSave, onCancel, catalog }) {
  const blankForm = () => ({
    id: uid(), clientName: "", birthDate: "", address: "", phone: "", email: "",
    delegateName: "", delegateRelation: "長女", delegatePhone: "", delegateEmail: "",
    expiresAt: "", trigger: "デジタル逝去判定（マイナンバーカード電子証明書の失効検知）または死亡診断書の提出による逝去確認がなされた場合",
    scope: ["サブスクリプションサービスの解約手続き", "SNSアカウントの削除・退会手続き"],
    saasList: [], esignService: "", status: "draft", createdAt: new Date().toISOString(),
  });

  const [form, setForm] = useState(initial || blankForm());
  const [tab, setTab]   = useState("basic");

  const upd        = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleScope = (label) => upd("scope", form.scope.includes(label) ? form.scope.filter(s => s !== label) : [...form.scope, label]);
  const toggleSaas  = (s)     => upd("saasList", form.saasList.find(x => x.id === s.id) ? form.saasList.filter(x => x.id !== s.id) : [...form.saasList, s]);

  const totalMonthly = form.saasList.reduce((a, s) => a + Number(s.price || 0), 0);

  const TABS = [
    { id: "basic",  label: "👤 基本情報" },
    { id: "scope",  label: "📋 委任範囲" },
    { id: "saas",   label: `📱 SaaS (${form.saasList.length})` },
    { id: "esign",  label: "✍️ 電子契約" },
  ];

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(26,46,26,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, padding: "14px" }}>
      <div style={{ background: "#FFFFFF", border: "1px solid #C0DEC8", borderRadius: "18px", width: "100%", maxWidth: "780px", maxHeight: "92vh", overflow: "hidden", display: "flex", flexDirection: "column" }}>

        {/* Header */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #E8F3EB", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: "16px", fontWeight: "900" }}>{initial ? "✏️ 委任状を編集" : "＋ 委任状を新規作成"}</div>
            <div style={{ fontSize: "11px", color: "#4A5E4A", marginTop: "2px" }}>保存後、PDF生成・電子契約送信が可能になります</div>
          </div>
          <button onClick={onCancel} style={{ background: "none", border: "none", color: "#4A5E4A", cursor: "pointer", fontSize: "20px" }}>✕</button>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: "4px", padding: "10px 20px 0", borderBottom: "1px solid #E8F3EB" }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              padding: "6px 14px", borderRadius: "8px 8px 0 0", border: "none", cursor: "pointer",
              background: tab === t.id ? "#D6EEDD" : "transparent",
              color: tab === t.id ? "#2D7D46" : "#607060", fontFamily: "inherit",
              fontSize: "12px", fontWeight: "700",
              borderBottom: tab === t.id ? "2px solid #4A9EFF" : "2px solid transparent",
            }}>{t.label}</button>
          ))}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "18px 20px" }}>

          {/* BASIC */}
          {tab === "basic" && (
            <div>
              <div style={{ fontSize: "12px", fontWeight: "800", color: "#2D7D46", marginBottom: "10px" }}>委任者（本人）情報</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "14px" }}>
                {[{ k: "clientName", l: "氏名 *", p: "田中 義雄" }, { k: "birthDate", l: "生年月日", p: "1953年4月15日" }, { k: "phone", l: "電話番号", p: "090-0000-0000" }, { k: "email", l: "メールアドレス", p: "example@email.com" }].map(({ k, l, p }) => (
                  <div key={k}><Lbl>{l}</Lbl><Inp value={form[k]} placeholder={p} onChange={e => upd(k, e.target.value)} /></div>
                ))}
                <div style={{ gridColumn: "span 2" }}><Lbl>住所</Lbl><Inp value={form.address} placeholder="東京都新宿区..." onChange={e => upd("address", e.target.value)} /></div>
              </div>
              <div style={{ fontSize: "12px", fontWeight: "800", color: "#7B2FBE", marginBottom: "10px" }}>受任者（代理人）情報</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "14px" }}>
                {[{ k: "delegateName", l: "氏名 *", p: "田中 花子" }, { k: "delegateRelation", l: "続柄・立場", p: "長女" }, { k: "delegatePhone", l: "電話番号", p: "080-0000-0000" }, { k: "delegateEmail", l: "メールアドレス *", p: "delegate@email.com" }].map(({ k, l, p }) => (
                  <div key={k}><Lbl>{l}</Lbl><Inp value={form[k]} placeholder={p} onChange={e => upd(k, e.target.value)} /></div>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div><Lbl>有効期限</Lbl><Inp value={form.expiresAt} placeholder="例: 2030年12月31日" onChange={e => upd("expiresAt", e.target.value)} /></div>
                <div><Lbl>発動条件</Lbl>
                  <Sel value={form.trigger} onChange={e => upd("trigger", e.target.value)}>
                    <option value="デジタル逝去判定（マイナンバーカード電子証明書の失効検知）または死亡診断書の提出による逝去確認がなされた場合">マイナ連携（推奨）</option>
                    <option value="死亡診断書の提出による逝去確認がなされた場合">書類提出のみ</option>
                    <option value="判断能力の喪失または死亡が確認された場合">死亡・判断能力喪失</option>
                  </Sel>
                </div>
              </div>
            </div>
          )}

          {/* SCOPE */}
          {tab === "scope" && (
            <div>
              <div style={{ fontSize: "12px", fontWeight: "800", marginBottom: "12px" }}>委任範囲を選択</div>
              {SCOPE_OPTIONS.map(s => {
                const checked = form.scope.includes(s.label);
                return (
                  <div key={s.id} onClick={() => toggleScope(s.label)} style={{
                    display: "flex", alignItems: "center", gap: "12px", padding: "11px 14px",
                    borderRadius: "10px", cursor: "pointer", marginBottom: "7px",
                    background: checked ? "#D6EEDD" : "#F8FBF9",
                    border: `1px solid ${checked ? "#4A9EFF55" : "#E8F3EB"}`,
                    transition: "all 0.15s",
                  }}>
                    <div style={{ width: "18px", height: "18px", borderRadius: "50%", border: `2px solid ${checked ? "#2D7D46" : "#C0DEC8"}`, background: checked ? "#2D7D46" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", flexShrink: 0 }}>{checked && "✓"}</div>
                    <div><div style={{ fontSize: "13px", fontWeight: "700" }}>{s.label}</div><div style={{ fontSize: "11px", color: "#4A5E4A" }}>{s.desc}</div></div>
                  </div>
                );
              })}
            </div>
          )}

          {/* SAAS */}
          {tab === "saas" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <div style={{ fontSize: "12px", fontWeight: "800" }}>対象SaaS（{form.saasList.length}件選択中）</div>
                {totalMonthly > 0 && <div style={{ fontSize: "13px", fontWeight: "800", color: "#1E7A3A" }}>合計 {fmt(totalMonthly)}/月</div>}
              </div>
              <SaasCatalog catalog={catalog} onSelect={toggleSaas} selectedIds={form.saasList.map(s => s.id)} />
            </div>
          )}

          {/* ESIGN */}
          {tab === "esign" && (
            <div>
              <div style={{ fontSize: "12px", fontWeight: "800", marginBottom: "4px" }}>電子契約サービス連携</div>
              <div style={{ fontSize: "11px", color: "#4A5E4A", marginBottom: "14px" }}>委任状に電子署名を付与し、法的効力を確保します</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                {ESIGN_SERVICES.map(svc => {
                  const sel = form.esignService === svc.id;
                  return (
                    <div key={svc.id} onClick={() => upd("esignService", sel ? "" : svc.id)} style={{
                      padding: "16px", borderRadius: "12px", cursor: "pointer",
                      background: sel ? `${svc.color}18` : "#F8FBF9",
                      border: `2px solid ${sel ? svc.color : "#E8F3EB"}`,
                      transition: "all 0.15s",
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                        <span style={{ fontSize: "24px" }}>{svc.logo}</span>
                        <div><div style={{ fontSize: "14px", fontWeight: "900", color: sel ? svc.color : "#1A2E1A" }}>{svc.name}</div><div style={{ fontSize: "10px", color: "#4A5E4A" }}>{svc.fee}</div></div>
                        {sel && <span style={{ marginLeft: "auto", color: svc.color, fontWeight: "700" }}>✓</span>}
                      </div>
                      <div style={{ fontSize: "11px", color: "#607060", marginBottom: "10px", lineHeight: "1.6" }}>{svc.desc}</div>
                      <div style={{ fontSize: "10px", color: "#4A5E4A" }}>
                        {svc.steps.map((step, i) => (
                          <div key={i} style={{ display: "flex", gap: "6px", marginBottom: "3px" }}>
                            <span style={{ color: svc.color, fontWeight: "700", minWidth: "14px" }}>{i + 1}.</span>
                            <span>{step}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              {form.esignService && (
                <div style={{ background: "#EBF5EE", border: "1px solid #C0DEC8", borderRadius: "10px", padding: "12px", fontSize: "11px", color: "#607060", lineHeight: "1.7" }}>
                  📧 保存後「署名依頼を送信」ボタンから、{ESIGN_SERVICES.find(s => s.id === form.esignService)?.name}経由で
                  受任者（{form.delegateEmail || "未設定"}）に署名依頼が送信されます。
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: "13px 20px", borderTop: "1px solid #E8F3EB", display: "flex", gap: "8px", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: "11px", color: "#4A5E4A" }}>{form.clientName && form.delegateName ? `${form.clientName} → ${form.delegateName}` : "氏名を入力してください"}</div>
          <div style={{ display: "flex", gap: "8px" }}>
            <Btn outline color="#607060" onClick={onCancel}>キャンセル</Btn>
            <Btn disabled={!form.clientName || !form.delegateName} onClick={() => onSave(form)}>💾 保存する</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── CLIENT DETAIL ────────────────────────────────────────────────
function ClientDetail({ client, catalog, mandates, settings, wills, tasks, onBack, onMandateUpdate, onWillUpdate, onTaskUpdate }) {
  const [tab, setTab]                 = useState("saas");
  const [clientSaasIds, setClientSaasIds] = useState(client.saas.map(s => s.catalogId));
  const [showCatalog, setShowCatalog] = useState(false);
  const [showMandateForm, setShowMandateForm] = useState(false);
  const [esignToast, setEsignToast]   = useState(false);

  const assignedSaas = clientSaasIds.map(id => catalog.find(s => s.id === id)).filter(Boolean);
  const monthly      = assignedSaas.reduce((a, s) => a + s.price, 0);
  const toggleSaas   = (s) => setClientSaasIds(prev => prev.includes(s.id) ? prev.filter(id => id !== s.id) : [...prev, s.id]);

  const clientMandate = mandates.find(m => m.clientId === client.id);
  const clientWill    = wills.find(w => w.clientId === client.id);
  const clientTasks   = tasks.filter(t => t.clientId === client.id);
  const pendingTasks  = clientTasks.filter(t => !t.done).length;

  const handleSaveMandate = async (formData) => {
    const newM    = { ...formData, clientId: client.id };
    const updated = clientMandate
      ? mandates.map(m => m.id === newM.id ? newM : m)
      : [...mandates, newM];
    onMandateUpdate(updated);
    await storageSet(STORAGE_MANDATES, updated);
    setShowMandateForm(false);
  };

  const handleSendEsign = async () => {
    if (!clientMandate) return;
    const updated = mandates.map(m => m.id === clientMandate.id ? { ...m, status: "sent", sentAt: new Date().toISOString() } : m);
    onMandateUpdate(updated);
    await storageSet(STORAGE_MANDATES, updated);
    setEsignToast(true);
    setTimeout(() => setEsignToast(false), 3500);
  };

  const TABS = [
    { id: "saas",    label: "📱 SaaS管理" },
    { id: "mandate", label: "📄 委任状" },
    { id: "will",    label: "📜 遺言状" },
    { id: "tasks",   label: `✅ タスク${pendingTasks > 0 ? ` (${pendingTasks})` : ""}` },
    { id: "myna",    label: "🪪 マイナ" },
  ];

  return (
    <div>
      {esignToast && (
        <div style={{ position: "fixed", top: "20px", right: "20px", background: "#EBF5EE", border: "1px solid #06D6A0", borderRadius: "12px", padding: "12px 18px", zIndex: 400, maxWidth: "340px" }}>
          <div style={{ fontSize: "13px", fontWeight: "800", color: "#2D7D46", marginBottom: "4px" }}>✅ 署名依頼を送信しました</div>
          <div style={{ fontSize: "11px", color: "#607060" }}>{clientMandate?.delegateEmail} に{ESIGN_SERVICES.find(s => s.id === clientMandate?.esignService)?.name || ""}経由で送信しました</div>
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
        <button onClick={onBack} style={{ background: "#E8F3EB", border: "none", color: "#1A2E1A", borderRadius: "8px", padding: "6px 12px", cursor: "pointer", fontFamily: "inherit", fontSize: "12px" }}>← 戻る</button>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "20px", fontWeight: "900" }}>{client.name}</span>
            <Badge status={clientMandate ? clientMandate.status : client.mandate.status} />
            <Badge status={client.mynaStatus} />
          </div>
          <div style={{ fontSize: "11px", color: "#4A5E4A" }}>{client.age}歳 · {client.email} · 委任: {client.delegateName}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: "10px", color: "#4A5E4A" }}>月額合計</div>
          <div style={{ fontSize: "20px", fontWeight: "900", color: "#1E7A3A" }}>{fmt(monthly)}</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "6px", marginBottom: "16px" }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: "7px 14px", borderRadius: "8px", border: "none", cursor: "pointer",
            background: tab === t.id ? "#D6EEDD" : "#F2F7F3",
            color: tab === t.id ? "#2D7D46" : "#607060", fontFamily: "inherit", fontSize: "12px", fontWeight: "700",
            borderBottom: tab === t.id ? "2px solid #4A9EFF" : "2px solid transparent",
          }}>{t.label}</button>
        ))}
      </div>

      {/* SaaS TAB */}
      {tab === "saas" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <div style={{ fontSize: "13px", fontWeight: "800" }}>登録SaaS（{assignedSaas.length}件）</div>
            <Btn small onClick={() => setShowCatalog(!showCatalog)}>{showCatalog ? "✕ 閉じる" : "＋ カタログから追加"}</Btn>
          </div>
          {showCatalog && (
            <Card style={{ marginBottom: "14px", borderColor: "#2D7D46" }}>
              <div style={{ fontSize: "12px", fontWeight: "800", color: "#2D7D46", marginBottom: "10px" }}>カタログから選択（チェックで追加/削除）</div>
              <SaasCatalog catalog={catalog} onSelect={toggleSaas} selectedIds={clientSaasIds} />
            </Card>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            {assignedSaas.map(s => (
              <div key={s.id} style={{ padding: "12px", borderRadius: "10px", background: "#F2F7F3", border: "1px solid #D4E8D8", display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "20px" }}>{s.logo}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "12px", fontWeight: "700" }}>{s.name}</div>
                  <div style={{ fontSize: "10px", color: "#4A5E4A" }}>{s.category} · {s.cancelMethod}</div>
                  <div style={{ fontSize: "13px", fontWeight: "800", color: "#1E7A3A" }}>{fmt(s.price)}/月</div>
                </div>
                <Btn small color="#C0392B" onClick={() => toggleSaas(s)}>解約</Btn>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MANDATE TAB */}
      {tab === "mandate" && (
        <div>
          {!clientMandate ? (
            <Card style={{ textAlign: "center", padding: "32px" }}>
              <div style={{ fontSize: "32px", marginBottom: "10px" }}>📄</div>
              <div style={{ fontSize: "14px", color: "#4A5E4A", marginBottom: "14px" }}>この顧客の委任状がまだ作成されていません</div>
              <Btn onClick={() => setShowMandateForm(true)}>＋ 委任状を作成する</Btn>
            </Card>
          ) : (
            <div>
              {/* Status bar */}
              <Card style={{ marginBottom: "14px", display: "flex", alignItems: "center", gap: "14px", padding: "14px 18px" }}>
                <div style={{ fontSize: "28px" }}>📄</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <span style={{ fontSize: "14px", fontWeight: "800" }}>委任状</span>
                    <Badge status={clientMandate.status} />
                    {clientMandate.esignService && (
                      <span style={{ fontSize: "9px", background: `${ESIGN_SERVICES.find(s => s.id === clientMandate.esignService)?.color}22`, color: ESIGN_SERVICES.find(s => s.id === clientMandate.esignService)?.color, border: `1px solid ${ESIGN_SERVICES.find(s => s.id === clientMandate.esignService)?.color}44`, borderRadius: "4px", padding: "1px 7px", fontWeight: "700" }}>
                        {ESIGN_SERVICES.find(s => s.id === clientMandate.esignService)?.logo} {ESIGN_SERVICES.find(s => s.id === clientMandate.esignService)?.name}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: "11px", color: "#4A5E4A" }}>
                    {clientMandate.clientName} → {clientMandate.delegateName}（{clientMandate.delegateRelation}）
                    {clientMandate.expiresAt && ` · 有効期限: ${clientMandate.expiresAt}`}
                    {clientMandate.sentAt && ` · 送信: ${fmtD(clientMandate.sentAt)}`}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                  <Btn small outline color="#8A6800" onClick={() => setShowMandateForm(true)}>✏️ 編集</Btn>
                  <Btn small color="#2D7D46" onClick={() => generateMandatePDF(clientMandate)}>📄 PDF生成</Btn>
                  {clientMandate.status !== "signed" && clientMandate.esignService && (
                    <Btn small color={ESIGN_SERVICES.find(s => s.id === clientMandate.esignService)?.color || "#1E7A3A"} onClick={handleSendEsign}>✍️ 署名依頼を送信</Btn>
                  )}
                </div>
              </Card>

              {/* Detail grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
                {[
                  { l: "委任者", v: clientMandate.clientName },
                  { l: "受任者", v: `${clientMandate.delegateName}（${clientMandate.delegateRelation}）` },
                  { l: "連絡先（受任者）", v: clientMandate.delegateEmail || "—" },
                  { l: "有効期限", v: clientMandate.expiresAt || "未設定" },
                ].map(({ l, v }) => (
                  <div key={l} style={{ background: "#F8FBF9", borderRadius: "8px", padding: "10px" }}>
                    <div style={{ fontSize: "10px", color: "#4A5E4A", marginBottom: "3px" }}>{l}</div>
                    <div style={{ fontSize: "12px", fontWeight: "700" }}>{v}</div>
                  </div>
                ))}
              </div>

              {/* Scope */}
              {(clientMandate.scope || []).length > 0 && (
                <Card style={{ marginBottom: "10px" }}>
                  <div style={{ fontSize: "11px", fontWeight: "800", color: "#4A5E4A", marginBottom: "8px" }}>委任範囲</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {clientMandate.scope.map((s, i) => (
                      <span key={i} style={{ fontSize: "11px", background: "#EBF5EE", color: "#2D7D46", borderRadius: "6px", padding: "3px 10px" }}>{s}</span>
                    ))}
                  </div>
                </Card>
              )}

              {/* SaaS list */}
              {(clientMandate.saasList || []).length > 0 && (
                <Card>
                  <div style={{ fontSize: "11px", fontWeight: "800", color: "#4A5E4A", marginBottom: "8px" }}>
                    対象SaaS（{clientMandate.saasList.length}件 · {fmt(clientMandate.saasList.reduce((a, s) => a + Number(s.price), 0))}/月）
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                    {clientMandate.saasList.map(s => (
                      <span key={s.id} style={{ fontSize: "10px", background: "rgba(6,214,160,0.1)", color: "#1E7A3A", borderRadius: "5px", padding: "2px 8px" }}>
                        {s.logo} {s.name} ({fmt(s.price)})
                      </span>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}
        </div>
      )}

      {/* MYNA TAB */}
      {tab === "myna" && (
        <Card>
          <div style={{ fontSize: "13px", fontWeight: "800", marginBottom: "14px" }}>マイナンバーカード連携状況</div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "14px", background: client.mynaStatus === "registered" ? "#E3F0FF" : "#FDECEA", borderRadius: "10px", marginBottom: "16px" }}>
            <span style={{ fontSize: "32px" }}>🪪</span>
            <div>
              <div style={{ fontSize: "13px", fontWeight: "800", marginBottom: "4px" }}>{client.mynaStatus === "registered" ? "マイナ連携済み · 日次監視中" : "マイナ未連携"}</div>
              <div style={{ fontSize: "11px", color: "#607060" }}>{client.mynaStatus === "registered" ? `最終確認日: ${client.mynaLastCheck}` : "書類提出による逝去判定を使用中"}</div>
            </div>
            <div style={{ marginLeft: "auto" }}><Badge status={client.mynaStatus} /></div>
          </div>
          {client.mynaStatus !== "registered" && (
            <div>
              <div style={{ fontSize: "12px", color: "#3A4E3A", marginBottom: "12px", lineHeight: "1.7" }}>マイナンバーカードと連携することで、死亡届受理時に電子証明書が自動失効し、システムが逝去を即座に検知します。</div>
              <Btn color="#1565C0">📧 マイナ連携の案内を送信</Btn>
            </div>
          )}
        </Card>
      )}

      {/* WILL TAB */}
      {tab === "will" && (
        <WillTab
          client={client}
          will={clientWill}
          onWillUpdate={onWillUpdate}
          allWills={wills}
        />
      )}

      {/* TASKS TAB */}
      {tab === "tasks" && (
        <TaskTab
          client={client}
          tasks={clientTasks}
          onTaskUpdate={onTaskUpdate}
          allTasks={tasks}
        />
      )}

      {showMandateForm && (
        <MandateFormModal
          initial={clientMandate ? { ...clientMandate } : { id: uid(), clientName: client.name, phone: client.phone, email: client.email, delegateName: client.delegateName, delegateRelation: client.delegateType === "family" ? "家族" : "士業", scope: ["サブスクリプションサービスの解約手続き"], saasList: assignedSaas, esignService: "", status: "draft", createdAt: new Date().toISOString() }}
          catalog={catalog}
          onSave={handleSaveMandate}
          onCancel={() => setShowMandateForm(false)}
        />
      )}
    </div>
  );
}

// ─── MANDATE MANAGEMENT (全委任状一覧) ────────────────────────────
function MandateManagement({ catalog, mandates, onMandateUpdate }) {
  const [showForm, setShowForm]   = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [filterStatus, setFilter] = useState("all");
  const [esignToast, setEsignToast] = useState(null);
  const [deleteCfm, setDeleteCfm] = useState(null);

  const persist = useCallback(async (list) => {
    onMandateUpdate(list);
    await storageSet(STORAGE_MANDATES, list);
  }, [onMandateUpdate]);

  const handleSave = async (m) => {
    const updated = mandates.find(x => x.id === m.id)
      ? mandates.map(x => x.id === m.id ? m : x)
      : [...mandates, m];
    await persist(updated);
    setShowForm(false); setEditTarget(null);
  };

  const handleSendEsign = async (m) => {
    const svc     = ESIGN_SERVICES.find(s => s.id === m.esignService);
    const updated = mandates.map(x => x.id === m.id ? { ...x, status: "sent", sentAt: new Date().toISOString() } : x);
    await persist(updated);
    setEsignToast({ name: m.delegateName, svc: svc?.name, email: m.delegateEmail });
    setTimeout(() => setEsignToast(null), 4000);
  };

  const filtered = mandates.filter(m => filterStatus === "all" || m.status === filterStatus);
  const stats = {
    total:   mandates.length,
    draft:   mandates.filter(m => m.status === "draft").length,
    pending: mandates.filter(m => ["pending", "sent"].includes(m.status)).length,
    signed:  mandates.filter(m => m.status === "signed").length,
  };

  return (
    <div>
      {esignToast && (
        <div style={{ position: "fixed", top: "20px", right: "20px", background: "#EBF5EE", border: "1px solid #06D6A0", borderRadius: "12px", padding: "12px 18px", zIndex: 300, maxWidth: "340px" }}>
          <div style={{ fontSize: "13px", fontWeight: "800", color: "#1E7A3A", marginBottom: "4px" }}>✅ 署名依頼を送信しました</div>
          <div style={{ fontSize: "11px", color: "#607060" }}>{esignToast.svc}経由で {esignToast.name}（{esignToast.email}）に送信しました</div>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
        <div>
          <div style={{ fontSize: "20px", fontWeight: "900" }}>委任状管理</div>
          <div style={{ fontSize: "12px", color: "#4A5E4A", marginTop: "2px" }}>PDF自動生成 · クラウドサイン / GMOサイン連携 · 永続保存</div>
        </div>
        <Btn onClick={() => { setEditTarget(null); setShowForm(true); }}>＋ 委任状を新規作成</Btn>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "10px", marginBottom: "16px" }}>
        {[{ l: "総件数", v: stats.total, c: "#1565C0" }, { l: "下書き", v: stats.draft, c: "#7A8F7A" }, { l: "署名待ち", v: stats.pending, c: "#f59e0b" }, { l: "署名済み", v: stats.signed, c: "#10b981" }].map(({ l, v, c }) => (
          <Card key={l} style={{ textAlign: "center", padding: "12px" }}>
            <div style={{ fontSize: "10px", color: "#4A5E4A", marginBottom: "4px" }}>{l}</div>
            <div style={{ fontSize: "22px", fontWeight: "900", color: c }}>{v}</div>
          </Card>
        ))}
      </div>

      <div style={{ display: "flex", gap: "6px", marginBottom: "14px" }}>
        {[["all", "すべて"], ["draft", "下書き"], ["pending", "署名待ち"], ["sent", "送信済み"], ["signed", "署名済み"]].map(([v, l]) => (
          <button key={v} onClick={() => setFilter(v)} style={{
            padding: "5px 14px", borderRadius: "99px", border: "none", cursor: "pointer",
            background: filterStatus === v ? "#2D7D46" : "#E8F3EB",
            color: filterStatus === v ? "#FFFFFF" : "#607060", fontSize: "11px", fontWeight: "700", fontFamily: "inherit",
          }}>{l}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card style={{ textAlign: "center", padding: "40px" }}>
          <div style={{ fontSize: "36px", marginBottom: "10px" }}>📄</div>
          <div style={{ fontSize: "14px", color: "#4A5E4A", marginBottom: "14px" }}>{mandates.length === 0 ? "委任状がまだありません" : "該当する委任状がありません"}</div>
          {mandates.length === 0 && <Btn onClick={() => setShowForm(true)}>最初の委任状を作成する</Btn>}
        </Card>
      ) : (
        filtered.map(m => {
          const esvc     = ESIGN_SERVICES.find(s => s.id === m.esignService);
          const monthly  = (m.saasList || []).reduce((a, s) => a + Number(s.price || 0), 0);
          return (
            <Card key={m.id} style={{ marginBottom: "10px" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
                <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "linear-gradient(135deg,#4A9EFF,#a855f7)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", fontWeight: "900", flexShrink: 0 }}>{(m.clientName || "?")[0]}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "7px", flexWrap: "wrap", marginBottom: "3px" }}>
                    <span style={{ fontSize: "14px", fontWeight: "800" }}>{m.clientName || "未設定"}</span>
                    <span style={{ fontSize: "11px", color: "#4A5E4A" }}>→</span>
                    <span style={{ fontSize: "12px", color: "#3A4E3A" }}>{m.delegateName || "未設定"}</span>
                    <Badge status={m.status} />
                    {esvc && <span style={{ fontSize: "9px", background: `${esvc.color}22`, color: esvc.color, border: `1px solid ${esvc.color}44`, borderRadius: "4px", padding: "1px 6px", fontWeight: "700" }}>{esvc.logo} {esvc.name}</span>}
                  </div>
                  <div style={{ fontSize: "11px", color: "#4A5E4A", display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <span>SaaS {(m.saasList || []).length}件</span>
                    {monthly > 0 && <span style={{ color: "#1E7A3A" }}>{fmt(monthly)}/月</span>}
                    <span>委任範囲 {(m.scope || []).length}項目</span>
                    <span>作成: {fmtD(m.createdAt)}</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                  <Btn small outline color="#8A6800" onClick={() => { setEditTarget(m); setShowForm(true); }}>✏️</Btn>
                  <Btn small color="#1565C0" onClick={() => generateMandatePDF(m)}>📄 PDF</Btn>
                  {m.status !== "signed" && m.esignService && (
                    <Btn small color={esvc?.color || "#1E7A3A"} onClick={() => handleSendEsign(m)}>✍️ 署名依頼</Btn>
                  )}
                  <Btn small outline color="#C0392B" onClick={() => setDeleteCfm(m.id)}>🗑</Btn>
                </div>
              </div>
            </Card>
          );
        })
      )}

      {deleteCfm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(26,46,26,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}>
          <Card style={{ maxWidth: "320px", borderColor: "rgba(255,107,107,0.4)" }}>
            <div style={{ fontSize: "15px", fontWeight: "800", color: "#C0392B", marginBottom: "8px" }}>削除の確認</div>
            <div style={{ fontSize: "12px", color: "#3A4E3A", marginBottom: "16px" }}>この委任状を削除します。この操作は取り消せません。</div>
            <div style={{ display: "flex", gap: "8px" }}>
              <Btn color="#C0392B" onClick={async () => { await persist(mandates.filter(m => m.id !== deleteCfm)); setDeleteCfm(null); }}>削除する</Btn>
              <Btn outline color="#607060" onClick={() => setDeleteCfm(null)}>戻る</Btn>
            </div>
          </Card>
        </div>
      )}

      {showForm && (
        <MandateFormModal
          initial={editTarget}
          catalog={catalog}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditTarget(null); }}
        />
      )}
    </div>
  );
}

// ─── WILL TAB (顧客詳細内) ───────────────────────────────────────
function WillTab({ client, will, onWillUpdate, allWills }) {
  const [showTemplates, setShowTemplates]   = useState(!will);
  const [showNotary, setShowNotary]         = useState(false);
  const [selectedNotary, setSelectedNotary] = useState(null);
  const [notaryToast, setNotaryToast]       = useState(false);

  const handleSelectTemplate = async (tpl) => {
    const newWill = {
      id: uid(),
      clientId: client.id,
      templateId: tpl.id,
      templateTitle: tpl.title,
      premium: tpl.premium,
      status: "draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      notaryOfficeId: null,
      notaryStatus: null, // null | "requested" | "confirmed" | "certified"
      sections: tpl.sections.map(s => ({ title: s, content: "" })),
    };
    const updated = allWills.find(w => w.clientId === client.id)
      ? allWills.map(w => w.clientId === client.id ? newWill : w)
      : [...allWills, newWill];
    onWillUpdate(updated);
    await storageSet(STORAGE_WILLS, updated);
    setShowTemplates(false);
  };

  const handleNotaryRequest = async () => {
    if (!selectedNotary || !will) return;
    const updated = allWills.map(w =>
      w.id === will.id ? { ...w, notaryOfficeId: selectedNotary, notaryStatus: "requested", notaryRequestedAt: new Date().toISOString() } : w
    );
    onWillUpdate(updated);
    await storageSet(STORAGE_WILLS, updated);
    setShowNotary(false);
    setNotaryToast(true);
    setTimeout(() => setNotaryToast(false), 3500);
  };

  const handleStatusChange = async (newStatus) => {
    if (!will) return;
    const updated = allWills.map(w => w.id === will.id ? { ...w, status: newStatus, updatedAt: new Date().toISOString() } : w);
    onWillUpdate(updated);
    await storageSet(STORAGE_WILLS, updated);
  };

  const notaryOffice = will?.notaryOfficeId ? NOTARY_OFFICES.find(n => n.id === will.notaryOfficeId) : null;

  const NOTARY_STATUS_CFG = {
    requested:  { label: "申請済み",   color: "#1565C0" },
    confirmed:  { label: "確認済み",   color: "#8A6800" },
    certified:  { label: "認証完了",   color: "#1E7A3A" },
  };

  return (
    <div>
      {notaryToast && (
        <div style={{ position: "fixed", top: "20px", right: "20px", background: "#EEF0FF", border: "1px solid #a855f7", borderRadius: "12px", padding: "12px 18px", zIndex: 400, maxWidth: "320px" }}>
          <div style={{ fontSize: "13px", fontWeight: "800", color: "#7B2FBE", marginBottom: "4px" }}>🏛 公証役場連携を申請しました</div>
          <div style={{ fontSize: "11px", color: "#607060" }}>{NOTARY_OFFICES.find(n => n.id === selectedNotary)?.name} に申請を送信しました</div>
        </div>
      )}

      {/* ── 現在の遺言状ステータス ── */}
      {will ? (
        <Card style={{ marginBottom: "14px", borderColor: "rgba(168,85,247,0.3)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                <span style={{ fontSize: "20px" }}>📜</span>
                <span style={{ fontSize: "14px", fontWeight: "800" }}>{will.templateTitle}</span>
                {will.premium && <span style={{ fontSize: "9px", background: "#FFD70020", color: "#8A6800", padding: "1px 6px", borderRadius: "4px", fontWeight: "700" }}>有料</span>}
              </div>
              <div style={{ fontSize: "11px", color: "#4A5E4A" }}>
                作成: {fmtD(will.createdAt)} · 更新: {fmtD(will.updatedAt)}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-end" }}>
              <select value={will.status} onChange={e => handleStatusChange(e.target.value)}
                style={{ background: "#F8FBF9", border: "1px solid rgba(168,85,247,0.4)", borderRadius: "6px", color: "#7B2FBE", fontSize: "11px", padding: "4px 8px", fontFamily: "inherit", fontWeight: "700", cursor: "pointer" }}>
                <option value="draft">✏️ 下書き</option>
                <option value="reviewing">🔍 確認中</option>
                <option value="completed">✅ 完成</option>
              </select>
              {will.notaryStatus && (
                <span style={{ fontSize: "10px", background: `${NOTARY_STATUS_CFG[will.notaryStatus]?.color}20`, color: NOTARY_STATUS_CFG[will.notaryStatus]?.color, padding: "2px 8px", borderRadius: "4px", fontWeight: "700" }}>
                  🏛 {NOTARY_STATUS_CFG[will.notaryStatus]?.label}
                </span>
              )}
            </div>
          </div>

          {/* 内容プレビュー（セクション） */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginBottom: "14px" }}>
            {(will.sections || []).map((s, i) => (
              <span key={i} style={{ fontSize: "10px", background: "#F3EEF9", color: "#c084fc", borderRadius: "5px", padding: "2px 9px" }}>{s.title}</span>
            ))}
          </div>

          {/* 公証役場連携ステータス */}
          {notaryOffice && (
            <div style={{ padding: "10px 12px", background: "rgba(168,85,247,0.08)", borderRadius: "8px", marginBottom: "12px" }}>
              <div style={{ fontSize: "11px", fontWeight: "700", color: "#7B2FBE", marginBottom: "3px" }}>🏛 {notaryOffice.name}</div>
              <div style={{ fontSize: "10px", color: "#4A5E4A" }}>{notaryOffice.address} · {notaryOffice.phone}</div>
            </div>
          )}

          <div style={{ display: "flex", gap: "7px", flexWrap: "wrap" }}>
            <Btn small color="#7B2FBE">📜 遺言状を表示</Btn>
            <Btn small outline color="#7B2FBE" onClick={() => setShowTemplates(true)}>テンプレート変更</Btn>
            {will.status === "completed" && !will.notaryOfficeId && (
              <Btn small outline color="#8A6800" onClick={() => setShowNotary(true)}>🏛 公証役場連携</Btn>
            )}
            {will.status === "completed" && will.notaryOfficeId && will.notaryStatus !== "certified" && (
              <Btn small color="#1E7A3A" onClick={() => {
                const updated = allWills.map(w => w.id === will.id ? { ...w, notaryStatus: "certified", updatedAt: new Date().toISOString() } : w);
                onWillUpdate(updated);
                storageSet(STORAGE_WILLS, updated);
              }}>✅ 認証完了</Btn>
            )}
          </div>
        </Card>
      ) : (
        <Card style={{ textAlign: "center", padding: "28px", marginBottom: "14px", borderColor: "rgba(168,85,247,0.2)" }}>
          <div style={{ fontSize: "36px", marginBottom: "10px" }}>📜</div>
          <div style={{ fontSize: "13px", color: "#4A5E4A", marginBottom: "14px" }}>遺言状がまだ作成されていません</div>
          <Btn color="#7B2FBE" onClick={() => setShowTemplates(true)}>遺言状の作成を開始</Btn>
        </Card>
      )}

      {/* ── テンプレート選択 ── */}
      {showTemplates && (
        <Card style={{ borderColor: "rgba(168,85,247,0.3)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <div style={{ fontSize: "13px", fontWeight: "800", color: "#7B2FBE" }}>📜 テンプレートを選択</div>
            {will && <button onClick={() => setShowTemplates(false)} style={{ background: "none", border: "none", color: "#4A5E4A", cursor: "pointer", fontSize: "16px" }}>✕</button>}
          </div>
          {WILL_TEMPLATES.map(tpl => (
            <div key={tpl.id} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "13px 14px", background: tpl.recommended ? "rgba(168,85,247,0.08)" : "#F5FAF6",
              borderRadius: "10px", marginBottom: "8px",
              border: tpl.recommended ? "1px solid rgba(168,85,247,0.3)" : "1px solid #EFF5F1",
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "3px" }}>
                  <span style={{ fontSize: "18px" }}>{tpl.icon}</span>
                  <span style={{ fontSize: "13px", fontWeight: "700" }}>{tpl.title}</span>
                  {tpl.recommended && <span style={{ fontSize: "9px", background: "#a855f720", color: "#7B2FBE", padding: "1px 6px", borderRadius: "4px", fontWeight: "700" }}>推奨</span>}
                  {tpl.premium && <span style={{ fontSize: "9px", background: "#FFD70020", color: "#8A6800", padding: "1px 6px", borderRadius: "4px", fontWeight: "700" }}>💎 有料</span>}
                </div>
                <div style={{ fontSize: "11px", color: "#4A5E4A" }}>{tpl.desc}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "5px" }}>
                  {tpl.sections.map(s => (
                    <span key={s} style={{ fontSize: "9px", background: "#EBF5EE", color: "#607060", borderRadius: "4px", padding: "1px 6px" }}>{s}</span>
                  ))}
                </div>
              </div>
              <Btn small outline color={tpl.premium ? "#8A6800" : "#7B2FBE"}
                style={{ marginLeft: "12px", flexShrink: 0 }}
                onClick={() => handleSelectTemplate(tpl)}>
                {tpl.premium ? "💎 使用する" : "使用する"}
              </Btn>
            </div>
          ))}
        </Card>
      )}

      {/* ── 公証役場選択モーダル ── */}
      {showNotary && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(26,46,26,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300 }}>
          <Card style={{ maxWidth: "520px", width: "90%", borderColor: "rgba(168,85,247,0.4)" }}>
            <div style={{ fontSize: "15px", fontWeight: "800", color: "#7B2FBE", marginBottom: "4px" }}>🏛 公証役場連携</div>
            <div style={{ fontSize: "11px", color: "#4A5E4A", marginBottom: "16px" }}>公正証書として認証を受けることで、遺言状の法的有効性が高まります</div>
            {NOTARY_OFFICES.map(n => (
              <div key={n.id} onClick={() => n.available && setSelectedNotary(n.id)} style={{
                padding: "12px 14px", borderRadius: "10px", marginBottom: "7px", cursor: n.available ? "pointer" : "not-allowed",
                background: selectedNotary === n.id ? "#F3EEF9" : n.available ? "#F8FBF9" : "#F5FAF6",
                border: `1.5px solid ${selectedNotary === n.id ? "#7B2FBE" : "#E8F3EB"}`,
                opacity: n.available ? 1 : 0.4,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: "700", marginBottom: "2px" }}>{n.name}</div>
                    <div style={{ fontSize: "10px", color: "#4A5E4A" }}>{n.address}</div>
                    <div style={{ fontSize: "10px", color: "#4A5E4A" }}>{n.phone}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                    {n.available
                      ? <span style={{ fontSize: "10px", color: "#1E7A3A", fontWeight: "700" }}>✓ 連携可能</span>
                      : <span style={{ fontSize: "10px", color: "#4A5E4A" }}>連携不可</span>}
                    {selectedNotary === n.id && <span style={{ fontSize: "11px", color: "#7B2FBE", fontWeight: "800" }}>✓ 選択中</span>}
                  </div>
                </div>
              </div>
            ))}
            <div style={{ display: "flex", gap: "8px", marginTop: "14px" }}>
              <Btn color="#7B2FBE" disabled={!selectedNotary} onClick={handleNotaryRequest}>📨 申請する</Btn>
              <Btn outline color="#607060" onClick={() => setShowNotary(false)}>キャンセル</Btn>
            </div>
            <div style={{ fontSize: "10px", color: "#607060", marginTop: "10px", lineHeight: "1.6" }}>
              ※ 本番環境では各公証役場との正式連携契約が必要です。このUIはプロトタイプです。
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ─── TASK TAB (顧客詳細内) ───────────────────────────────────────
function TaskTab({ client, tasks, onTaskUpdate, allTasks }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", due: "", category: "mandate", note: "" });

  const saveTask = async () => {
    if (!form.title) return;
    const newTask = {
      id: uid(),
      clientId: client.id,
      title: form.title,
      due: form.due,
      category: form.category,
      note: form.note,
      done: false,
      createdAt: new Date().toISOString(),
    };
    const updated = [...allTasks, newTask];
    onTaskUpdate(updated);
    await storageSet(STORAGE_TASKS, updated);
    setForm({ title: "", due: "", category: "mandate", note: "" });
    setShowForm(false);
  };

  const toggleDone = async (taskId) => {
    const updated = allTasks.map(t => t.id === taskId ? { ...t, done: !t.done, doneAt: !t.done ? new Date().toISOString() : null } : t);
    onTaskUpdate(updated);
    await storageSet(STORAGE_TASKS, updated);
  };

  const deleteTask = async (taskId) => {
    const updated = allTasks.filter(t => t.id !== taskId);
    onTaskUpdate(updated);
    await storageSet(STORAGE_TASKS, updated);
  };

  const pending   = tasks.filter(t => !t.done);
  const completed = tasks.filter(t => t.done);
  const today     = new Date().toISOString().slice(0, 10);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
        <div style={{ fontSize: "13px", fontWeight: "800" }}>
          タスク管理
          <span style={{ fontSize: "11px", color: "#4A5E4A", marginLeft: "8px", fontWeight: "400" }}>
            未完了 {pending.length}件 / 完了 {completed.length}件
          </span>
        </div>
        <Btn small onClick={() => setShowForm(!showForm)}>＋ タスク追加</Btn>
      </div>

      {/* タスク追加フォーム */}
      {showForm && (
        <Card style={{ marginBottom: "14px", borderColor: "#2D7D46" }}>
          <div style={{ fontSize: "12px", fontWeight: "800", color: "#1565C0", marginBottom: "12px" }}>＋ 新しいタスク</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
            <div style={{ gridColumn: "span 2" }}>
              <Lbl>タスク名 *</Lbl>
              <Inp value={form.title} placeholder="例: 委任状への署名取得" onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div>
              <Lbl>期限</Lbl>
              <Inp type="date" value={form.due} onChange={e => setForm(f => ({ ...f, due: e.target.value }))} />
            </div>
            <div>
              <Lbl>カテゴリ</Lbl>
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                style={{ width: "100%", background: "#F8FBF9", border: "1px solid #C0DEC8", borderRadius: "8px", color: "#1A2E1A", fontSize: "12px", padding: "8px 10px", fontFamily: "inherit" }}>
                {TASK_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
              </select>
            </div>
            <div style={{ gridColumn: "span 2" }}>
              <Lbl>メモ</Lbl>
              <Inp value={form.note} placeholder="補足情報など（任意）" onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <Btn disabled={!form.title} onClick={saveTask}>追加する</Btn>
            <Btn outline color="#607060" onClick={() => setShowForm(false)}>キャンセル</Btn>
          </div>
        </Card>
      )}

      {/* 未完了タスク */}
      {pending.length === 0 && !showForm && (
        <Card style={{ textAlign: "center", padding: "24px", marginBottom: "12px" }}>
          <div style={{ fontSize: "28px", marginBottom: "8px" }}>🎉</div>
          <div style={{ fontSize: "12px", color: "#4A5E4A" }}>すべてのタスクが完了しています</div>
        </Card>
      )}
      {pending.map(t => {
        const cat  = TASK_CATEGORIES.find(c => c.id === t.category);
        const over = t.due && t.due < today;
        const soon = t.due && !over && t.due <= new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
        return (
          <div key={t.id} style={{
            display: "flex", alignItems: "flex-start", gap: "10px", padding: "11px 14px",
            borderRadius: "10px", marginBottom: "7px",
            background: over ? "#FDF2F2" : "#F8FBF9",
            border: `1px solid ${over ? "rgba(255,107,107,0.3)" : soon ? "rgba(255,215,0,0.2)" : "#EBF5EE"}`,
          }}>
            <div onClick={() => toggleDone(t.id)} style={{
              width: "18px", height: "18px", borderRadius: "50%", border: `2px solid ${cat?.color || "#607060"}`,
              background: "transparent", cursor: "pointer", flexShrink: 0, marginTop: "1px",
              display: "flex", alignItems: "center", justifyContent: "center",
            }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "13px", fontWeight: "700", marginBottom: "3px" }}>{t.title}</div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                {cat && <span style={{ fontSize: "10px", background: `${cat.color}18`, color: cat.color, borderRadius: "4px", padding: "1px 7px", fontWeight: "700" }}>{cat.icon} {cat.label}</span>}
                {t.due && <span style={{ fontSize: "10px", fontWeight: "700", color: over ? "#C0392B" : soon ? "#8A6800" : "#607060" }}>{over ? "⚠️ 期限切れ: " : "📅 "}{t.due}</span>}
              </div>
              {t.note && <div style={{ fontSize: "10px", color: "#4A5E4A", marginTop: "4px" }}>{t.note}</div>}
            </div>
            <button onClick={() => deleteTask(t.id)} style={{ background: "none", border: "none", color: "#607060", cursor: "pointer", fontSize: "14px", padding: "2px" }}>🗑</button>
          </div>
        );
      })}

      {/* 完了済みタスク（折りたたみ） */}
      {completed.length > 0 && (
        <details style={{ marginTop: "10px" }}>
          <summary style={{ fontSize: "11px", color: "#4A5E4A", cursor: "pointer", padding: "6px 0", userSelect: "none" }}>
            ✓ 完了済み ({completed.length}件)
          </summary>
          <div style={{ marginTop: "8px" }}>
            {completed.map(t => {
              const cat = TASK_CATEGORIES.find(c => c.id === t.category);
              return (
                <div key={t.id} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "9px 14px", borderRadius: "9px", marginBottom: "5px", background: "#F5FAF6", opacity: 0.6 }}>
                  <div onClick={() => toggleDone(t.id)} style={{ width: "18px", height: "18px", borderRadius: "50%", background: "#1E7A3A", cursor: "pointer", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px" }}>✓</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "12px", textDecoration: "line-through", color: "#4A5E4A" }}>{t.title}</div>
                    {t.doneAt && <div style={{ fontSize: "9px", color: "#607060" }}>完了: {fmtD(t.doneAt)}</div>}
                  </div>
                  <button onClick={() => deleteTask(t.id)} style={{ background: "none", border: "none", color: "#4A5E4A", cursor: "pointer", fontSize: "12px" }}>🗑</button>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}

// ─── GLOBAL TASK VIEW (士業ダッシュボード全顧客) ─────────────────
function GlobalTaskView({ clients, tasks, onTaskUpdate, onSelectClient }) {
  const [filterCat,    setFilterCat]    = useState("all");
  const [filterDone,   setFilterDone]   = useState("pending"); // pending | done | all
  const [showForm,     setShowForm]     = useState(false);
  const [form,         setForm]         = useState({ title: "", due: "", category: "mandate", clientId: "", note: "" });
  const today = new Date().toISOString().slice(0, 10);

  const saveTask = async () => {
    if (!form.title || !form.clientId) return;
    const newTask = {
      id: uid(), clientId: Number(form.clientId), title: form.title,
      due: form.due, category: form.category, note: form.note,
      done: false, createdAt: new Date().toISOString(),
    };
    const updated = [...tasks, newTask];
    onTaskUpdate(updated);
    await storageSet(STORAGE_TASKS, updated);
    setForm({ title: "", due: "", category: "mandate", clientId: "", note: "" });
    setShowForm(false);
  };

  const toggleDone = async (taskId) => {
    const updated = tasks.map(t => t.id === taskId ? { ...t, done: !t.done, doneAt: !t.done ? new Date().toISOString() : null } : t);
    onTaskUpdate(updated);
    await storageSet(STORAGE_TASKS, updated);
  };

  const deleteTask = async (taskId) => {
    const updated = tasks.filter(t => t.id !== taskId);
    onTaskUpdate(updated);
    await storageSet(STORAGE_TASKS, updated);
  };

  const filtered = tasks
    .filter(t => filterCat  === "all"     || t.category === filterCat)
    .filter(t => filterDone === "all"     || (filterDone === "pending" ? !t.done : t.done))
    .sort((a, b) => {
      if (!a.due && !b.due) return 0;
      if (!a.due) return 1;
      if (!b.due) return -1;
      return a.due.localeCompare(b.due);
    });

  const overdue = tasks.filter(t => !t.done && t.due && t.due < today).length;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
        <div>
          <div style={{ fontSize: "20px", fontWeight: "900" }}>タスク管理</div>
          <div style={{ fontSize: "12px", color: "#4A5E4A", marginTop: "2px" }}>全顧客のToDoと期限を一元管理</div>
        </div>
        <Btn onClick={() => setShowForm(!showForm)}>＋ タスク追加</Btn>
      </div>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "10px", marginBottom: "16px" }}>
        {[
          { l: "総タスク",      v: tasks.length,                           c: "#1565C0" },
          { l: "未完了",        v: tasks.filter(t => !t.done).length,      c: "#8A6800" },
          { l: "期限切れ",      v: overdue,                                c: overdue > 0 ? "#C0392B" : "#607060" },
          { l: "完了済み",      v: tasks.filter(t => t.done).length,       c: "#1E7A3A" },
        ].map(({ l, v, c }) => (
          <Card key={l} style={{ textAlign: "center", padding: "12px" }}>
            <div style={{ fontSize: "10px", color: "#4A5E4A", marginBottom: "4px" }}>{l}</div>
            <div style={{ fontSize: "22px", fontWeight: "900", color: c }}>{v}</div>
          </Card>
        ))}
      </div>

      {/* 追加フォーム */}
      {showForm && (
        <Card style={{ marginBottom: "16px", borderColor: "#2D7D46" }}>
          <div style={{ fontSize: "13px", fontWeight: "800", color: "#1565C0", marginBottom: "12px" }}>＋ タスクを追加</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
            <div style={{ gridColumn: "span 2" }}>
              <Lbl>タスク名 *</Lbl>
              <Inp value={form.title} placeholder="例: 委任状への署名取得" onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div>
              <Lbl>対象顧客 *</Lbl>
              <select value={form.clientId} onChange={e => setForm(f => ({ ...f, clientId: e.target.value }))}
                style={{ width: "100%", background: "#F8FBF9", border: "1px solid #C0DEC8", borderRadius: "8px", color: form.clientId ? "#1A2E1A" : "#4A5E4A", fontSize: "12px", padding: "8px 10px", fontFamily: "inherit" }}>
                <option value="">顧客を選択...</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <Lbl>カテゴリ</Lbl>
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                style={{ width: "100%", background: "#F8FBF9", border: "1px solid #C0DEC8", borderRadius: "8px", color: "#1A2E1A", fontSize: "12px", padding: "8px 10px", fontFamily: "inherit" }}>
                {TASK_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
              </select>
            </div>
            <div>
              <Lbl>期限</Lbl>
              <Inp type="date" value={form.due} onChange={e => setForm(f => ({ ...f, due: e.target.value }))} />
            </div>
            <div>
              <Lbl>メモ</Lbl>
              <Inp value={form.note} placeholder="補足情報（任意）" onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <Btn disabled={!form.title || !form.clientId} onClick={saveTask}>追加する</Btn>
            <Btn outline color="#607060" onClick={() => setShowForm(false)}>キャンセル</Btn>
          </div>
        </Card>
      )}

      {/* フィルター */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: "4px" }}>
          {[["pending", "未完了"], ["done", "完了"], ["all", "すべて"]].map(([v, l]) => (
            <button key={v} onClick={() => setFilterDone(v)} style={{
              padding: "4px 12px", borderRadius: "99px", border: "none", cursor: "pointer",
              background: filterDone === v ? "#2D7D46" : "#E8F3EB",
              color: filterDone === v ? "#FFFFFF" : "#607060", fontSize: "11px", fontWeight: "700", fontFamily: "inherit",
            }}>{l}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
          <button onClick={() => setFilterCat("all")} style={{ padding: "4px 10px", borderRadius: "99px", border: "none", cursor: "pointer", background: filterCat === "all" ? "#B0D4BC" : "#EFF5F1", color: filterCat === "all" ? "#1A2E1A" : "#607060", fontSize: "11px", fontWeight: "700", fontFamily: "inherit" }}>すべて</button>
          {TASK_CATEGORIES.map(c => (
            <button key={c.id} onClick={() => setFilterCat(c.id)} style={{
              padding: "4px 10px", borderRadius: "99px", border: "none", cursor: "pointer",
              background: filterCat === c.id ? `${c.color}20` : "#EFF5F1",
              color: filterCat === c.id ? c.color : "#607060", fontSize: "11px", fontWeight: "700", fontFamily: "inherit",
            }}>{c.icon} {c.label}</button>
          ))}
        </div>
      </div>

      {/* タスク一覧 */}
      {filtered.length === 0 ? (
        <Card style={{ textAlign: "center", padding: "32px" }}>
          <div style={{ fontSize: "32px", marginBottom: "10px" }}>✅</div>
          <div style={{ fontSize: "14px", color: "#4A5E4A" }}>
            {tasks.length === 0 ? "タスクがまだありません" : "該当するタスクがありません"}
          </div>
        </Card>
      ) : (
        filtered.map(t => {
          const cat    = TASK_CATEGORIES.find(c => c.id === t.category);
          const client = clients.find(c => c.id === t.clientId);
          const over   = t.due && t.due < today && !t.done;
          const soon   = t.due && !over && !t.done && t.due <= new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
          return (
            <div key={t.id} style={{
              display: "flex", alignItems: "flex-start", gap: "12px", padding: "12px 16px",
              borderRadius: "11px", marginBottom: "7px",
              background: over ? "#FDF2F2" : t.done ? "#F5FAF6" : "#F8FBF9",
              border: `1px solid ${over ? "rgba(255,107,107,0.3)" : soon ? "rgba(255,215,0,0.2)" : "#EBF5EE"}`,
              opacity: t.done ? 0.55 : 1,
            }}>
              <div onClick={() => toggleDone(t.id)} style={{
                width: "20px", height: "20px", borderRadius: "50%", cursor: "pointer", flexShrink: 0, marginTop: "1px",
                background: t.done ? "#1E7A3A" : "transparent",
                border: `2px solid ${t.done ? "#1E7A3A" : cat?.color || "#607060"}`,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px",
              }}>{t.done && "✓"}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "13px", fontWeight: "700", textDecoration: t.done ? "line-through" : "none", color: t.done ? "#4A5E4A" : "#1A2E1A", marginBottom: "4px" }}>{t.title}</div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                  {client && (
                    <button onClick={() => onSelectClient(client)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer", fontSize: "11px", color: "#1565C0", fontFamily: "inherit" }}>
                      👤 {client.name}
                    </button>
                  )}
                  {cat && <span style={{ fontSize: "10px", background: `${cat.color}18`, color: cat.color, borderRadius: "4px", padding: "1px 7px", fontWeight: "700" }}>{cat.icon} {cat.label}</span>}
                  {t.due && <span style={{ fontSize: "10px", fontWeight: "700", color: over ? "#C0392B" : soon ? "#8A6800" : "#607060" }}>{over ? "⚠️ 期限切れ: " : soon ? "⏰ 直近: " : "📅 "}{t.due}</span>}
                  {t.done && t.doneAt && <span style={{ fontSize: "10px", color: "#607060" }}>完了: {fmtD(t.doneAt)}</span>}
                </div>
                {t.note && <div style={{ fontSize: "10px", color: "#4A5E4A", marginTop: "4px" }}>{t.note}</div>}
              </div>
              <button onClick={() => deleteTask(t.id)} style={{ background: "none", border: "none", color: "#607060", cursor: "pointer", fontSize: "14px", padding: "2px", flexShrink: 0 }}>🗑</button>
            </div>
          );
        })
      )}
    </div>
  );
}

// ─── GLOBAL WILL VIEW (士業ダッシュボード全顧客) ──────────────────
function GlobalWillView({ clients, wills, onWillUpdate, onSelectClient }) {
  const completedCount  = wills.filter(w => w.status === "completed").length;
  const draftCount      = wills.filter(w => w.status === "draft" || w.status === "reviewing").length;
  const certifiedCount  = wills.filter(w => w.notaryStatus === "certified").length;
  const noneCount       = clients.length - wills.filter(w => w.clientId).length;

  return (
    <div>
      <div style={{ fontSize: "20px", fontWeight: "900", marginBottom: "4px" }}>遺言状管理</div>
      <div style={{ fontSize: "12px", color: "#4A5E4A", marginBottom: "20px" }}>全顧客の遺言状進捗と公証役場連携状況</div>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "10px", marginBottom: "20px" }}>
        {[
          { l: "作成済み",    v: wills.filter(w => w.clientId).length,  c: "#7B2FBE" },
          { l: "下書き/確認中", v: draftCount,                           c: "#1565C0" },
          { l: "完成",        v: completedCount,                         c: "#1E7A3A" },
          { l: "公証認証済み", v: certifiedCount,                        c: "#8A6800" },
        ].map(({ l, v, c }) => (
          <Card key={l} style={{ textAlign: "center", padding: "12px" }}>
            <div style={{ fontSize: "10px", color: "#4A5E4A", marginBottom: "4px" }}>{l}</div>
            <div style={{ fontSize: "22px", fontWeight: "900", color: c }}>{v}</div>
          </Card>
        ))}
      </div>

      {/* 顧客ごとの遺言状カード */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
        {clients.map(c => {
          const will = wills.find(w => w.clientId === c.id);
          const notaryOffice = will?.notaryOfficeId ? NOTARY_OFFICES.find(n => n.id === will.notaryOfficeId) : null;
          return (
            <Card key={c.id} style={{ borderColor: will?.notaryStatus === "certified" ? "rgba(255,215,0,0.3)" : will ? "rgba(168,85,247,0.2)" : "#EFF5F1" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: `hsl(${c.id * 80},50%,30%)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: "800" }}>{c.name[0]}</div>
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: "700" }}>{c.name}</div>
                    <div style={{ fontSize: "10px", color: "#4A5E4A" }}>{c.age}歳</div>
                  </div>
                </div>
                {will ? (
                  <span style={{
                    fontSize: "10px", fontWeight: "700", padding: "2px 8px", borderRadius: "99px",
                    background: will.status === "completed" ? "#06D6A020" : will.status === "reviewing" ? "#4A9EFF20" : "#E8EEE8",
                    color: will.status === "completed" ? "#1E7A3A" : will.status === "reviewing" ? "#1565C0" : "#7A8F7A",
                  }}>
                    {will.status === "completed" ? "✅ 完成" : will.status === "reviewing" ? "🔍 確認中" : "✏️ 下書き"}
                  </span>
                ) : (
                  <span style={{ fontSize: "10px", color: "#607060", background: "#F2F7F3", padding: "2px 8px", borderRadius: "99px" }}>未作成</span>
                )}
              </div>

              {will ? (
                <div>
                  <div style={{ fontSize: "11px", fontWeight: "700", color: "#c084fc", marginBottom: "4px" }}>{will.templateTitle}</div>
                  {notaryOffice && (
                    <div style={{ fontSize: "10px", color: "#4A5E4A", marginBottom: "6px" }}>
                      🏛 {notaryOffice.name}
                      {will.notaryStatus === "certified" && <span style={{ color: "#8A6800", marginLeft: "4px", fontWeight: "700" }}>· 認証済</span>}
                    </div>
                  )}
                  <div style={{ fontSize: "10px", color: "#4A5E4A" }}>更新: {fmtD(will.updatedAt)}</div>
                </div>
              ) : (
                <div style={{ fontSize: "11px", color: "#4A5E4A" }}>遺言状の作成が必要です</div>
              )}

              <div style={{ marginTop: "10px" }}>
                <Btn small outline color="#7B2FBE" onClick={() => onSelectClient(c)}>
                  {will ? "詳細を見る" : "作成する"}
                </Btn>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}


function SettingsPage({ settings, onSettingsUpdate }) {
  const [form, setForm] = useState(settings);
  const [saved, setSaved]   = useState(false);
  const upd = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    await onSettingsUpdate(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const activeEsvc = ESIGN_SERVICES.find(s => s.id === form.esignService);

  return (
    <div>
      <div style={{ fontSize: "20px", fontWeight: "900", marginBottom: "4px" }}>設定</div>
      <div style={{ fontSize: "12px", color: "#4A5E4A", marginBottom: "22px" }}>士業・管理者側の基本情報と電子契約サービス連携を設定します</div>

      {/* ── 事務所情報 ── */}
      <Card style={{ marginBottom: "16px" }}>
        <div style={{ fontSize: "13px", fontWeight: "800", color: "#1565C0", marginBottom: "14px" }}>🏢 事務所・担当者情報</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          {[
            { k: "officeName",  l: "事務所名",     p: "山田法律事務所" },
            { k: "officeEmail", l: "代表メール",    p: "info@yamada-law.jp" },
            { k: "officePhone", l: "電話番号",      p: "03-0000-0000" },
          ].map(({ k, l, p }) => (
            <div key={k}><Lbl>{l}</Lbl><Inp value={form[k]} placeholder={p} onChange={e => upd(k, e.target.value)} /></div>
          ))}
        </div>
      </Card>

      {/* ── 電子契約サービス選択 ── */}
      <Card style={{ marginBottom: "16px" }}>
        <div style={{ fontSize: "13px", fontWeight: "800", color: "#7B2FBE", marginBottom: "6px" }}>✍️ 電子契約サービス連携</div>
        <div style={{ fontSize: "11px", color: "#4A5E4A", marginBottom: "16px" }}>
          ここで選択したサービスが委任状送信時に自動使用されます。顧客ポータルには電子契約の選択肢は表示されません。
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
          {/* 未設定オプション */}
          <div onClick={() => upd("esignService", "")} style={{
            padding: "14px", borderRadius: "12px", cursor: "pointer", textAlign: "center",
            background: !form.esignService ? "rgba(148,163,184,0.15)" : "#F8FBF9",
            border: `2px solid ${!form.esignService ? "#7A8F7A" : "#E8F3EB"}`,
          }}>
            <div style={{ fontSize: "24px", marginBottom: "5px" }}>🚫</div>
            <div style={{ fontSize: "12px", fontWeight: "800", color: !form.esignService ? "#7A8F7A" : "#4A5E4A" }}>使用しない</div>
            <div style={{ fontSize: "10px", color: "#4A5E4A", marginTop: "3px" }}>PDF印刷・手書き署名</div>
            {!form.esignService && <div style={{ fontSize: "10px", color: "#7A8F7A", marginTop: "6px", fontWeight: "700" }}>✓ 選択中</div>}
          </div>

          {ESIGN_SERVICES.map(svc => {
            const sel = form.esignService === svc.id;
            return (
              <div key={svc.id} onClick={() => upd("esignService", svc.id)} style={{
                padding: "14px", borderRadius: "12px", cursor: "pointer",
                background: sel ? `${svc.color}18` : "#F8FBF9",
                border: `2px solid ${sel ? svc.color : "#E8F3EB"}`,
                transition: "all 0.15s",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <span style={{ fontSize: "22px" }}>{svc.logo}</span>
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: "900", color: sel ? svc.color : "#1A2E1A" }}>{svc.name}</div>
                    <div style={{ fontSize: "10px", color: "#4A5E4A" }}>{svc.fee}</div>
                  </div>
                  {sel && <span style={{ marginLeft: "auto", color: svc.color, fontWeight: "700", fontSize: "13px" }}>✓</span>}
                </div>
                <div style={{ fontSize: "10px", color: "#607060", lineHeight: "1.6", marginBottom: "8px" }}>{svc.desc}</div>
                <div style={{ fontSize: "9px", color: "#4A5E4A" }}>
                  {svc.steps.map((step, i) => (
                    <div key={i} style={{ display: "flex", gap: "5px", marginBottom: "2px" }}>
                      <span style={{ color: svc.color, fontWeight: "700" }}>{i + 1}.</span><span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* API設定（サービス選択時のみ表示） */}
        {activeEsvc && (
          <div style={{ background: `${activeEsvc.color}0d`, border: `1px solid ${activeEsvc.color}33`, borderRadius: "10px", padding: "14px" }}>
            <div style={{ fontSize: "12px", fontWeight: "800", color: activeEsvc.color, marginBottom: "12px" }}>
              {activeEsvc.logo} {activeEsvc.name} API接続設定
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div>
                <Lbl>APIキー</Lbl>
                <Inp value={form.esignApiKey} placeholder="sk-xxxxxxxxxxxxxxxx" type="password"
                  onChange={e => upd("esignApiKey", e.target.value)} />
              </div>
              <div>
                <Lbl>Webhook URL（任意）</Lbl>
                <Inp value={form.esignWebhookUrl} placeholder="https://your-server.com/webhook"
                  onChange={e => upd("esignWebhookUrl", e.target.value)} />
              </div>
            </div>
            <div style={{ fontSize: "10px", color: "#4A5E4A", marginTop: "8px", lineHeight: "1.7" }}>
              ※ APIキーは暗号化して保存されます。本番環境では各サービスの管理画面から発行してください。
            </div>

            {/* Auto-send toggle */}
            <div onClick={() => upd("autoSendOnMandate", !form.autoSendOnMandate)}
              style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "12px", padding: "10px", background: "#E8EEE8", borderRadius: "8px", cursor: "pointer" }}>
              <div style={{
                width: "36px", height: "20px", borderRadius: "99px", background: form.autoSendOnMandate ? activeEsvc.color : "#C0DEC8",
                position: "relative", transition: "background 0.2s", flexShrink: 0,
              }}>
                <div style={{
                  position: "absolute", top: "2px", left: form.autoSendOnMandate ? "18px" : "2px",
                  width: "16px", height: "16px", borderRadius: "50%", background: "#1A2E1A",
                  transition: "left 0.2s",
                }} />
              </div>
              <div>
                <div style={{ fontSize: "12px", fontWeight: "700" }}>委任状作成時に自動送信</div>
                <div style={{ fontSize: "10px", color: "#4A5E4A" }}>ONにすると署名依頼ボタンを押さずに自動で{activeEsvc.name}から送信されます</div>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* 接続テスト・保存 */}
      <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
        <Btn onClick={handleSave} color="#1E7A3A">💾 設定を保存する</Btn>
        {form.esignApiKey && (
          <Btn outline color="#1565C0">🔌 接続テスト</Btn>
        )}
        {saved && (
          <span style={{ fontSize: "12px", color: "#1E7A3A", fontWeight: "700" }}>✓ 保存しました</span>
        )}
      </div>
    </div>
  );
}

// ─── CUSTOMER PORTAL ──────────────────────────────────────────────
// ─── SAAS ROW (完了画面用) ────────────────────────────────────────
function SaasRow({ service }) {
  const [status, setStatus]   = useState("active"); // active | confirming | cancelled
  const [toast, setToast]     = useState(false);

  const handleCancelClick = () => setStatus("confirming");
  const handleConfirm     = () => {
    setStatus("cancelled");
    setToast(true);
    setTimeout(() => setToast(false), 3000);
  };
  const handleUndo        = () => setStatus("active");

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: "12px",
      padding: "12px 14px", borderRadius: "10px",
      background: status === "cancelled" ? "#F5FAF6" : "#FFFFFF",
      border: `1px solid ${status === "cancelled" ? "#D4E8D8" : status === "confirming" ? "#C0392B" : "#D4E8D8"}`,
      transition: "all 0.2s", position: "relative", overflow: "hidden",
    }}>
      {/* キャンセル確認オーバーレイ */}
      {status === "confirming" && (
        <div style={{
          position: "absolute", inset: 0, background: "rgba(255,248,248,0.97)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "12px 14px", borderRadius: "10px", zIndex: 2,
        }}>
          <div>
            <div style={{ fontSize: "12px", fontWeight: "800", color: "#C0392B", marginBottom: "2px" }}>⚠️ {service.name} を解約しますか？</div>
            <div style={{ fontSize: "10px", color: "#607060" }}>担当者に解約依頼が送信されます。取り消しも可能です。</div>
          </div>
          <div style={{ display: "flex", gap: "7px", flexShrink: 0 }}>
            <Btn small color="#C0392B" onClick={handleConfirm}>解約する</Btn>
            <Btn small outline color="#607060" onClick={() => setStatus("active")}>戻る</Btn>
          </div>
        </div>
      )}

      {/* サービスアイコン・名前 */}
      <span style={{ fontSize: "22px", flexShrink: 0, opacity: status === "cancelled" ? 0.4 : 1 }}>{service.logo}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "2px" }}>
          <span style={{
            fontSize: "13px", fontWeight: "700",
            color: status === "cancelled" ? "#7A947A" : "#1A2E1A",
            textDecoration: status === "cancelled" ? "line-through" : "none",
          }}>{service.name}</span>
          <span style={{ fontSize: "10px", background: "#EBF5EE", color: "#2D7D46", borderRadius: "4px", padding: "1px 6px" }}>{service.category}</span>
          {status === "cancelled" && (
            <span style={{ fontSize: "10px", background: "#EEEEEE", color: "#607060", borderRadius: "4px", padding: "1px 6px", fontWeight: "700" }}>解約依頼済</span>
          )}
        </div>
        <div style={{ fontSize: "11px", color: "#4A5E4A", display: "flex", gap: "10px" }}>
          <span style={{ fontWeight: "800", color: status === "cancelled" ? "#7A947A" : "#2D7D46" }}>{fmt(service.price)}/月</span>
          <span>解約方法: {service.cancelMethod}</span>
        </div>
      </div>

      {/* 解約ボタン */}
      {status === "active" && (
        <Btn small color="#C0392B" onClick={handleCancelClick}>解約する</Btn>
      )}
      {status === "cancelled" && (
        <Btn small outline color="#607060" onClick={handleUndo}>取り消す</Btn>
      )}

      {/* トースト */}
      {toast && (
        <div style={{
          position: "fixed", bottom: "24px", right: "24px",
          background: "#FFF8F8", border: "1px solid #C0392B",
          borderRadius: "10px", padding: "10px 16px", zIndex: 999,
          boxShadow: "0 4px 12px rgba(192,57,43,0.15)",
          fontSize: "12px", fontWeight: "700", color: "#C0392B",
        }}>
          {service.name} の解約依頼を送信しました
        </div>
      )}
    </div>
  );
}

function CustomerPortal({ catalog, mandates, settings, onMandateUpdate }) {
  const [portalTab, setPortalTab] = useState("register");

  // ウィザード state
  const [step, setStep] = useState(1);
  // Step1: 基本情報
  const [basicInfo, setBasicInfo] = useState({
    name: "", birthDate: "", email: "", phone: "", address: "", mynaLinked: null,
  });
  // Step2: SaaS選択
  const [selectedIds, setSelectedIds] = useState([]);
  // Step3: 委任設定
  const [delegateType, setDelegateType] = useState(""); // "family" | "office"
  const [familyDelegate, setFamilyDelegate] = useState({ name: "", relation: "", email: "", phone: "" });
  const [consent, setConsent] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const toggleId     = (s) => setSelectedIds(prev => prev.includes(s.id) ? prev.filter(id => id !== s.id) : [...prev, s.id]);
  const selectedSaas = selectedIds.map(id => catalog.find(s => s.id === id)).filter(Boolean);
  const total        = selectedSaas.reduce((a, s) => a + s.price, 0);

  // 士業側で設定された電子契約サービスを自動使用
  const activeEsvc = ESIGN_SERVICES.find(s => s.id === settings.esignService);

  const STEPS = ["基本情報", "SaaS選択", "委任設定", "確認・送信"];

  const resetWizard = () => {
    setStep(1);
    setBasicInfo({ name: "", birthDate: "", email: "", phone: "", address: "", mynaLinked: null });
    setSelectedIds([]);
    setDelegateType("");
    setFamilyDelegate({ name: "", relation: "", email: "", phone: "" });
    setConsent(false);
    setSubmitted(false);
  };

  const handleSubmit = async () => {
    const delegateName  = delegateType === "office"
      ? (settings.officeName || "担当士業事務所")
      : familyDelegate.name;
    const delegateEmail = delegateType === "office"
      ? settings.officeEmail
      : familyDelegate.email;
    const delegatePhone = delegateType === "office"
      ? settings.officePhone
      : familyDelegate.phone;
    const delegateRelation = delegateType === "office" ? "士業事務所" : familyDelegate.relation;

    const newMandate = {
      id: uid(),
      status: "pending",
      createdAt: new Date().toISOString(),
      // 委任者（顧客）情報
      clientName:     basicInfo.name,
      birthDate:      basicInfo.birthDate,
      email:          basicInfo.email,
      phone:          basicInfo.phone,
      address:        basicInfo.address,
      clientId:       null,
      mynaLinked:     basicInfo.mynaLinked,
      // 受任者情報
      delegateType,
      delegateName,
      delegateRelation,
      delegateEmail,
      delegatePhone,
      // 委任内容
      saasList:       selectedSaas,
      scope:          ["サブスクリプションサービスの解約手続き", "SNSアカウントの削除・退会手続き"],
      trigger: basicInfo.mynaLinked
        ? "デジタル逝去判定（マイナンバーカード電子証明書の失効検知）または死亡診断書の提出による逝去確認がなされた場合"
        : "死亡診断書の提出による逝去確認がなされた場合",
      // 電子契約（士業設定から自動引き継ぎ）
      esignService:   settings.esignService || "",
    };

    const updated = [...mandates, newMandate];
    onMandateUpdate(updated);
    await storageSet(STORAGE_MANDATES, updated);
    setSubmitted(true);
  };

  // ── 完了画面 ──
  if (submitted) {
    const delegateLabel = delegateType === "office"
      ? (settings.officeName || "担当士業事務所")
      : familyDelegate.name;

    return (
      <div>
        <div style={{ fontSize: "20px", fontWeight: "900", marginBottom: "4px" }}>顧客ポータル</div>
        <div style={{ fontSize: "12px", color: "#4A5E4A", marginBottom: "20px" }}>登録が完了しました。以下で登録内容をご確認いただけます。</div>

        {/* ── 完了バナー ── */}
        <div style={{ background: "linear-gradient(135deg, #EBF5EE, #D6EEDD)", border: "1px solid #C0DEC8", borderRadius: "14px", padding: "20px 24px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{ fontSize: "40px", flexShrink: 0 }}>✅</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "16px", fontWeight: "900", color: "#1E5C30", marginBottom: "6px" }}>登録・申請が完了しました</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
              <span style={{ fontSize: "11px", background: "#FFFFFF", borderRadius: "6px", padding: "3px 10px", color: "#2D7D46", fontWeight: "700", border: "1px solid #C0DEC8" }}>
                📋 {selectedIds.length}件 · {fmt(total)}/月
              </span>
              <span style={{ fontSize: "11px", background: "#FFFFFF", borderRadius: "6px", padding: "3px 10px", color: basicInfo.mynaLinked ? "#1565C0" : "#4A5E4A", fontWeight: "700", border: "1px solid #C0DEC8" }}>
                {basicInfo.mynaLinked ? "🪪 マイナ連携済み" : "📄 書類提出"}
              </span>
              <span style={{ fontSize: "11px", background: "#FFFFFF", borderRadius: "6px", padding: "3px 10px", color: delegateType === "office" ? "#7B2FBE" : "#2D7D46", fontWeight: "700", border: "1px solid #C0DEC8" }}>
                {delegateType === "office" ? "⚖️" : "👨‍👩‍👧"} {delegateLabel}
              </span>
              {activeEsvc && (
                <span style={{ fontSize: "11px", background: "#FFFFFF", borderRadius: "6px", padding: "3px 10px", color: activeEsvc.color, fontWeight: "700", border: "1px solid #C0DEC8" }}>
                  {activeEsvc.logo} {activeEsvc.name}で署名依頼済み
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ── 登録SaaS一覧 ── */}
        <Card style={{ marginBottom: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div>
              <div style={{ fontSize: "14px", fontWeight: "800", color: "#1A2E1A" }}>📱 登録済みSaaSサービス</div>
              <div style={{ fontSize: "11px", color: "#4A5E4A", marginTop: "2px" }}>解約ボタンを押すと担当者に解約依頼が送信されます</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "10px", color: "#4A5E4A" }}>月額合計</div>
              <div style={{ fontSize: "22px", fontWeight: "900", color: "#2D7D46" }}>{fmt(total)}</div>
            </div>
          </div>

          {selectedSaas.length === 0 ? (
            <div style={{ textAlign: "center", padding: "24px", color: "#7A947A", fontSize: "13px" }}>
              登録されているSaaSはありません
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {selectedSaas.map((s) => (
                <SaasRow key={s.id} service={s} />
              ))}
            </div>
          )}

          <div style={{ marginTop: "16px", paddingTop: "14px", borderTop: "1px solid #D4E8D8", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", color: "#4A5E4A" }}>※ 解約手続きは委任状の署名完了後に有効になります</span>
            <span style={{ fontSize: "13px", fontWeight: "900", color: "#2D7D46" }}>{selectedIds.length}件登録中</span>
          </div>
        </Card>

        {/* ── アクションボタン ── */}
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Btn color="#2D7D46" onClick={() => { resetWizard(); setPortalTab("mymandate"); }}>📄 委任状を確認する</Btn>
          <Btn outline color="#2D7D46" onClick={resetWizard}>＋ 新規登録に戻る</Btn>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ fontSize: "20px", fontWeight: "900", marginBottom: "4px" }}>顧客ポータル</div>
      <div style={{ fontSize: "12px", color: "#4A5E4A", marginBottom: "16px" }}>サブスク登録・委任状申請・マイナ連携をまとめて行えます</div>

      {/* タブ */}
      <div style={{ display: "flex", gap: "6px", marginBottom: "20px" }}>
        {[["register", "📝 新規登録"], ["mymandate", `📄 委任状一覧 (${mandates.filter(m => m.clientId === null).length})`]].map(([id, label]) => (
          <button key={id} onClick={() => setPortalTab(id)} style={{
            padding: "7px 16px", borderRadius: "8px", border: "none", cursor: "pointer",
            background: portalTab === id ? "#D6EEDD" : "#F2F7F3",
            color: portalTab === id ? "#2D7D46" : "#607060", fontFamily: "inherit", fontSize: "12px", fontWeight: "700",
            borderBottom: portalTab === id ? "2px solid #4A9EFF" : "2px solid transparent",
          }}>{label}</button>
        ))}
      </div>

      {/* ── 委任状一覧 ── */}
      {portalTab === "mymandate" && (
        <div>
          {mandates.filter(m => m.clientId === null).length === 0 ? (
            <Card style={{ textAlign: "center", padding: "40px" }}>
              <div style={{ fontSize: "36px", marginBottom: "10px" }}>📄</div>
              <div style={{ fontSize: "14px", color: "#4A5E4A", marginBottom: "14px" }}>申請済みの委任状がありません</div>
              <Btn onClick={() => setPortalTab("register")}>＋ 新規登録する</Btn>
            </Card>
          ) : (
            mandates.filter(m => m.clientId === null).map(m => {
              const esvc    = ESIGN_SERVICES.find(s => s.id === m.esignService);
              const monthly = (m.saasList || []).reduce((a, s) => a + Number(s.price || 0), 0);
              return (
                <Card key={m.id} style={{ marginBottom: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{ fontSize: "28px" }}>📄</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "3px" }}>
                        <span style={{ fontSize: "13px", fontWeight: "800" }}>委任状</span>
                        <Badge status={m.status} />
                        {m.delegateType === "office"
                          ? <span style={{ fontSize: "9px", background: "rgba(168,85,247,0.15)", color: "#7B2FBE", borderRadius: "4px", padding: "1px 6px", fontWeight: "700" }}>⚖️ 士業事務所</span>
                          : <span style={{ fontSize: "9px", background: "rgba(6,214,160,0.15)", color: "#1E7A3A", borderRadius: "4px", padding: "1px 6px", fontWeight: "700" }}>👨‍👩‍👧 家族・親族</span>
                        }
                        {esvc && <span style={{ fontSize: "9px", background: `${esvc.color}22`, color: esvc.color, borderRadius: "4px", padding: "1px 6px", fontWeight: "700" }}>{esvc.logo} {esvc.name}</span>}
                      </div>
                      <div style={{ fontSize: "11px", color: "#4A5E4A" }}>
                        代理人: {m.delegateName}（{m.delegateRelation}）· SaaS {(m.saasList || []).length}件 · {fmt(monthly)}/月 · 申請: {fmtD(m.createdAt)}
                      </div>
                    </div>
                    <Btn small color="#1565C0" onClick={() => generateMandatePDF(m)}>📄 PDF確認</Btn>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* ── 新規登録ウィザード ── */}
      {portalTab === "register" && (
        <>
          {/* ステップインジケーター */}
          <div style={{ display: "flex", alignItems: "center", marginBottom: "22px" }}>
            {STEPS.map((s, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", flex: 1 }}>
                <div style={{
                  width: "28px", height: "28px", borderRadius: "50%", flexShrink: 0,
                  background: step > i + 1 ? "#1E7A3A" : step === i + 1 ? "#1565C0" : "#D0E8D4",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: "800",
                }}>{step > i + 1 ? "✓" : i + 1}</div>
                <div style={{ fontSize: "11px", color: step === i + 1 ? "#1A2E1A" : "#7A947A", margin: "0 6px", whiteSpace: "nowrap" }}>{s}</div>
                {i < STEPS.length - 1 && <div style={{ flex: 1, height: "1px", background: step > i + 1 ? "#1E7A3A" : "#D0E8D4", marginRight: "6px" }} />}
              </div>
            ))}
          </div>

          <Card>
            {/* ══ STEP 1: 基本情報 ══ */}
            {step === 1 && (
              <div>
                <div style={{ fontSize: "13px", fontWeight: "800", color: "#1565C0", marginBottom: "14px" }}>👤 ご本人の基本情報</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                  {[
                    { k: "name",      l: "お名前 *",    p: "田中 義雄" },
                    { k: "birthDate", l: "生年月日",     p: "1953年4月15日" },
                    { k: "email",     l: "メールアドレス *", p: "tanaka@example.com" },
                    { k: "phone",     l: "電話番号",     p: "090-0000-0000" },
                  ].map(({ k, l, p }) => (
                    <div key={k}>
                      <Lbl>{l}</Lbl>
                      <Inp value={basicInfo[k]} placeholder={p}
                        onChange={e => setBasicInfo(f => ({ ...f, [k]: e.target.value }))} />
                    </div>
                  ))}
                  <div style={{ gridColumn: "span 2" }}>
                    <Lbl>住所</Lbl>
                    <Inp value={basicInfo.address} placeholder="東京都新宿区西新宿1-1-1"
                      onChange={e => setBasicInfo(f => ({ ...f, address: e.target.value }))} />
                  </div>
                </div>

                {/* マイナ連携選択 */}
                <div style={{ fontSize: "12px", fontWeight: "800", marginBottom: "10px" }}>🪪 マイナンバーカード連携（推奨）</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
                  {[
                    { val: true,  icon: "🪪", title: "マイナカードで連携する",  desc: "日次自動監視で確実な逝去検知", accent: "#1565C0" },
                    { val: false, icon: "📄", title: "書類提出で対応する",      desc: "死亡診断書を担当者に提出",    accent: "#7A8F7A" },
                  ].map(({ val, icon, title, desc, accent }) => {
                    const sel = basicInfo.mynaLinked === val;
                    return (
                      <div key={String(val)} onClick={() => setBasicInfo(f => ({ ...f, mynaLinked: val }))} style={{
                        padding: "14px", borderRadius: "12px", cursor: "pointer", textAlign: "center",
                        background: sel ? `${accent}18` : "#F8FBF9",
                        border: `2px solid ${sel ? accent : "#D0E8D4"}`,
                        transition: "all 0.15s",
                      }}>
                        <div style={{ fontSize: "28px", marginBottom: "6px" }}>{icon}</div>
                        <div style={{ fontSize: "12px", fontWeight: "800", color: sel ? accent : "#ccc" }}>{title}</div>
                        <div style={{ fontSize: "10px", color: "#4A5E4A", marginTop: "3px" }}>{desc}</div>
                        {sel && <div style={{ fontSize: "10px", color: accent, marginTop: "6px", fontWeight: "700" }}>✓ 選択中</div>}
                      </div>
                    );
                  })}
                </div>

                <Btn disabled={!basicInfo.name || !basicInfo.email || basicInfo.mynaLinked === null}
                  onClick={() => setStep(2)}>次へ →</Btn>
              </div>
            )}

            {/* ══ STEP 2: SaaS選択 ══ */}
            {step === 2 && (
              <div>
                <div style={{ fontSize: "13px", fontWeight: "800", marginBottom: "4px" }}>📱 ご利用中のSaaSを選択</div>
                <div style={{ fontSize: "11px", color: "#4A5E4A", marginBottom: "14px" }}>
                  カテゴリーや検索で絞り込めます。チェックを入れると委任状の対象サービスになります。
                </div>
                <SaasCatalog catalog={catalog} onSelect={toggleId} selectedIds={selectedIds} />
                <div style={{ display: "flex", gap: "8px", marginTop: "16px", alignItems: "center" }}>
                  <Btn outline color="#607060" onClick={() => setStep(1)}>← 戻る</Btn>
                  <Btn onClick={() => setStep(3)}>次へ →</Btn>
                  {selectedIds.length > 0 && (
                    <span style={{ fontSize: "11px", color: "#1E7A3A", marginLeft: "4px" }}>
                      ✓ {selectedIds.length}件選択中 · {fmt(total)}/月
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* ══ STEP 3: 委任設定 ══ */}
            {step === 3 && (
              <div>
                <div style={{ fontSize: "13px", fontWeight: "800", marginBottom: "14px" }}>🤝 委任先を選択してください</div>

                {/* 委任タイプ選択 */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "20px" }}>
                  {[
                    {
                      val: "family", icon: "👨‍👩‍👧", title: "家族・親族に委任",
                      desc: "お子様・配偶者など信頼できる家族を代理人に指定します",
                      accent: "#1E7A3A",
                    },
                    {
                      val: "office", icon: "⚖️", title: "士業事務所に委任",
                      desc: settings.officeName
                        ? `担当事務所「${settings.officeName}」が代理人となります`
                        : "担当の弁護士・行政書士事務所が代理人となります",
                      accent: "#7B2FBE",
                    },
                  ].map(({ val, icon, title, desc, accent }) => {
                    const sel = delegateType === val;
                    return (
                      <div key={val} onClick={() => setDelegateType(val)} style={{
                        padding: "18px", borderRadius: "14px", cursor: "pointer",
                        background: sel ? `${accent}18` : "#F8FBF9",
                        border: `2px solid ${sel ? accent : "#E8F3EB"}`,
                        transition: "all 0.15s",
                      }}>
                        <div style={{ fontSize: "32px", marginBottom: "8px" }}>{icon}</div>
                        <div style={{ fontSize: "14px", fontWeight: "900", color: sel ? accent : "#1A2E1A", marginBottom: "6px" }}>{title}</div>
                        <div style={{ fontSize: "11px", color: "#4A5E4A", lineHeight: "1.7" }}>{desc}</div>
                        {sel && <div style={{ fontSize: "11px", color: accent, marginTop: "8px", fontWeight: "700" }}>✓ 選択中</div>}
                      </div>
                    );
                  })}
                </div>

                {/* 家族を選択した場合 → 代理人情報入力 */}
                {delegateType === "family" && (
                  <div style={{ marginBottom: "16px" }}>
                    <div style={{ fontSize: "12px", fontWeight: "800", color: "#1E7A3A", marginBottom: "10px" }}>👤 代理人（家族）の情報</div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                      {[
                        { k: "name",     l: "お名前 *",       p: "田中 花子" },
                        { k: "relation", l: "続柄 *",         p: "長女" },
                        { k: "email",    l: "メールアドレス *", p: "hanako@email.com" },
                        { k: "phone",    l: "電話番号",        p: "080-0000-0000" },
                      ].map(({ k, l, p }) => (
                        <div key={k}>
                          <Lbl>{l}</Lbl>
                          <Inp value={familyDelegate[k]} placeholder={p}
                            onChange={e => setFamilyDelegate(f => ({ ...f, [k]: e.target.value }))} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 士業を選択した場合 → 事務所情報表示（読み取り専用） */}
                {delegateType === "office" && (
                  <div style={{ marginBottom: "16px", padding: "14px", background: "rgba(168,85,247,0.08)", border: "1px solid rgba(168,85,247,0.25)", borderRadius: "10px" }}>
                    <div style={{ fontSize: "12px", fontWeight: "800", color: "#7B2FBE", marginBottom: "10px" }}>⚖️ 委任先事務所</div>
                    {settings.officeName ? (
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                        {[
                          { l: "事務所名",   v: settings.officeName },
                          { l: "メール",     v: settings.officeEmail || "—" },
                          { l: "電話番号",   v: settings.officePhone || "—" },
                        ].map(({ l, v }) => (
                          <div key={l} style={{ background: "#E8EEE8", borderRadius: "6px", padding: "8px" }}>
                            <div style={{ fontSize: "9px", color: "#4A5E4A" }}>{l}</div>
                            <div style={{ fontSize: "12px", fontWeight: "700", marginTop: "2px" }}>{v}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: "11px", color: "#4A5E4A" }}>事務所情報は担当者が設定します。登録後に担当者より連絡があります。</div>
                    )}
                  </div>
                )}

                {/* 電子契約サービスの表示（士業側設定から自動引き継ぎ） */}
                <div style={{ padding: "12px", background: "#F8FBF9", borderRadius: "10px", marginBottom: "16px" }}>
                  <div style={{ fontSize: "11px", color: "#4A5E4A", marginBottom: "6px" }}>✍️ 署名方法（事務所設定）</div>
                  {activeEsvc ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ fontSize: "20px" }}>{activeEsvc.logo}</span>
                      <div>
                        <div style={{ fontSize: "12px", fontWeight: "700", color: activeEsvc.color }}>{activeEsvc.name}で電子署名</div>
                        <div style={{ fontSize: "10px", color: "#4A5E4A" }}>登録後、担当者から署名依頼メールが届きます</div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: "11px", color: "#4A5E4A" }}>📬 書面での署名（担当者より郵送・持参）</div>
                  )}
                </div>

                {/* 同意チェック */}
                <div onClick={() => setConsent(!consent)} style={{
                  display: "flex", alignItems: "center", gap: "10px", padding: "11px 13px",
                  background: "#F5FAF6", borderRadius: "8px", cursor: "pointer", marginBottom: "16px",
                }}>
                  <div style={{
                    width: "16px", height: "16px", border: `2px solid ${consent ? "#1E7A3A" : "#607060"}`,
                    background: consent ? "#1E7A3A" : "transparent", borderRadius: "4px",
                    display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", flexShrink: 0,
                  }}>{consent && "✓"}</div>
                  <div style={{ fontSize: "11px", color: "#3A4E3A", lineHeight: "1.6" }}>
                    個人情報の取り扱い・委任状の内容・マイナンバーカード連携に関する利用規約に同意します
                  </div>
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <Btn outline color="#607060" onClick={() => setStep(2)}>← 戻る</Btn>
                  <Btn onClick={() => setStep(4)} color="#1565C0"
                    disabled={
                      !delegateType ||
                      !consent ||
                      (delegateType === "family" && (!familyDelegate.name || !familyDelegate.email))
                    }>次へ →</Btn>
                </div>
              </div>
            )}

            {/* ══ STEP 4: 確認・送信 ══ */}
            {step === 4 && (
              <div>
                <div style={{ fontSize: "13px", fontWeight: "800", marginBottom: "16px" }}>📋 登録内容の確認</div>

                {/* サマリーカード */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
                  {[
                    { icon: "👤", l: "委任者（ご本人）", v: basicInfo.name, sub: basicInfo.email },
                    { icon: delegateType === "office" ? "⚖️" : "👨‍👩‍👧", l: "受任者（代理人）",
                      v: delegateType === "office" ? (settings.officeName || "士業事務所") : familyDelegate.name,
                      sub: delegateType === "office" ? "士業事務所" : `${familyDelegate.relation} · ${familyDelegate.email}` },
                    { icon: "📱", l: "対象SaaS",
                      v: `${selectedIds.length}件`, sub: selectedIds.length > 0 ? `月額 ${fmt(total)}` : "サービスなし" },
                    { icon: basicInfo.mynaLinked ? "🪪" : "📄", l: "逝去判定方式",
                      v: basicInfo.mynaLinked ? "マイナ連携（日次自動検知）" : "書類提出",
                      sub: basicInfo.mynaLinked ? "電子証明書による自動検知" : "死亡診断書の提出" },
                  ].map(({ icon, l, v, sub }) => (
                    <div key={l} style={{ background: "#F8FBF9", borderRadius: "10px", padding: "12px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "5px" }}>
                        <span style={{ fontSize: "18px" }}>{icon}</span>
                        <span style={{ fontSize: "10px", color: "#4A5E4A" }}>{l}</span>
                      </div>
                      <div style={{ fontSize: "13px", fontWeight: "800" }}>{v}</div>
                      <div style={{ fontSize: "10px", color: "#4A5E4A", marginTop: "2px" }}>{sub}</div>
                    </div>
                  ))}
                </div>

                {/* 電子契約バナー */}
                {activeEsvc ? (
                  <div style={{
                    padding: "12px 14px", borderRadius: "10px", marginBottom: "16px",
                    background: `${activeEsvc.color}12`, border: `1px solid ${activeEsvc.color}33`,
                    display: "flex", alignItems: "center", gap: "10px",
                  }}>
                    <span style={{ fontSize: "22px" }}>{activeEsvc.logo}</span>
                    <div>
                      <div style={{ fontSize: "12px", fontWeight: "800", color: activeEsvc.color }}>
                        {activeEsvc.name}で電子署名されます
                      </div>
                      <div style={{ fontSize: "10px", color: "#607060", marginTop: "2px" }}>
                        登録後、{delegateType === "office" ? settings.officeEmail || "事務所" : familyDelegate.email} に署名依頼メールが自動送信されます
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: "12px", background: "#F8FBF9", borderRadius: "10px", marginBottom: "16px", fontSize: "11px", color: "#4A5E4A" }}>
                    📬 書面での署名手続きになります。担当者よりご連絡します。
                  </div>
                )}

                <div style={{ display: "flex", gap: "8px" }}>
                  <Btn outline color="#607060" onClick={() => setStep(3)}>← 戻る</Btn>
                  <Btn color="#1E7A3A" onClick={handleSubmit}>✅ 登録・申請する</Btn>
                </div>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────
export default function App() {
  const [mode, setMode]             = useState("lawyer");
  const [view, setView]             = useState("dashboard");
  const [catalog, setCatalog]       = useState(DEFAULT_CATALOG);
  const [clients]                   = useState(MOCK_CLIENTS);
  const [mandates, setMandates]     = useState([]);
  const [wills, setWills]           = useState([]);
  const [tasks, setTasks]           = useState([]);
  const [settings, setSettings]     = useState(DEFAULT_SETTINGS);
  const [selectedClient, setSelectedClient] = useState(null);
  const [loading, setLoading]       = useState(true);

  // Load persisted data
  useEffect(() => {
    Promise.all([
      storageGet(STORAGE_MANDATES),
      storageGet(STORAGE_CATALOG),
      storageGet(STORAGE_SETTINGS),
      storageGet(STORAGE_WILLS),
      storageGet(STORAGE_TASKS),
    ]).then(([m, c, s, w, t]) => {
      if (m) setMandates(m);
      if (c) setCatalog(c);
      if (s) setSettings({ ...DEFAULT_SETTINGS, ...s });
      if (w) setWills(w);
      if (t) setTasks(t);
      setLoading(false);
    });
  }, []);

  // Persist catalog on change (skip initial load)
  const updateCatalog = useCallback(async (updated) => {
    setCatalog(updated);
    await storageSet(STORAGE_CATALOG, updated);
  }, []);

  const updateMandates = useCallback((updated) => { setMandates(updated); }, []);

  const updateWills = useCallback((updated) => { setWills(updated); }, []);

  const updateTasks = useCallback((updated) => { setTasks(updated); }, []);

  const updateSettings = useCallback(async (updated) => {
    setSettings(updated);
    await storageSet(STORAGE_SETTINGS, updated);
  }, []);

  const LAWYER_NAV = [
    { id: "dashboard", icon: "⊞",  label: "ダッシュボード" },
    { id: "mandates",  icon: "📄",  label: "委任状管理" },
    { id: "wills",     icon: "📜",  label: "遺言状管理" },
    { id: "tasks",     icon: "✅",  label: `タスク管理${tasks.filter(t => !t.done).length > 0 ? ` (${tasks.filter(t => !t.done).length})` : ""}` },
    { id: "death",     icon: "🪪",  label: "逝去判定" },
    { id: "catalog",   icon: "📋",  label: "SaaSカタログ" },
    { id: "settings",  icon: "⚙️",  label: "設定" },
  ];

  if (loading) return (
    <div style={{ minHeight: "100vh", background: "#F5FAF6", display: "flex", alignItems: "center", justifyContent: "center", color: "#1A2E1A", fontFamily: "'Noto Sans JP',sans-serif" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: "32px", marginBottom: "12px" }}>⏳</div>
        <div style={{ fontSize: "14px", color: "#4A5E4A" }}>データを読み込み中...</div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#F5FAF6", fontFamily: "'Noto Sans JP','Hiragino Kaku Gothic ProN',sans-serif", color: "#1A2E1A", display: "flex" }}>

      {/* ── SIDEBAR ── */}
      <div style={{ width: "210px", flexShrink: 0, background: "#EAF5EE", borderRight: "1px solid #C0DEC8", display: "flex", flexDirection: "column", padding: "20px 12px" }}>
        <div style={{ fontSize: "16px", fontWeight: "900", marginBottom: "2px", background: "linear-gradient(135deg, #2D7D46, #1E5C30)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", letterSpacing: "-0.3px" }}>LifeFlow β</div>
        <div style={{ fontSize: "9px", color: "#7A947A", marginBottom: "18px" }}>デジタル終活管理 v5.0</div>

        {/* Mode toggle */}
        <div style={{ background: "#EFF5F1", borderRadius: "8px", padding: "3px", marginBottom: "14px" }}>
          {[["lawyer", "⚖️ 士業・管理者"], ["client", "👤 顧客ポータル"]].map(([m, lbl]) => (
            <button key={m} onClick={() => { setMode(m); setView(m === "lawyer" ? "dashboard" : "portal"); setSelectedClient(null); }} style={{
              display: "block", width: "100%", padding: "6px 8px", borderRadius: "6px", border: "none",
              background: mode === m ? "#C8E6D0" : "transparent",
              color: mode === m ? "#2D7D46" : "#4A5E4A", cursor: "pointer", fontFamily: "inherit",
              fontSize: "11px", fontWeight: "700", marginBottom: "2px", textAlign: "left",
            }}>{lbl}</button>
          ))}
        </div>

        {mode === "lawyer" && LAWYER_NAV.map(n => (
          <button key={n.id} onClick={() => { setView(n.id); setSelectedClient(null); }} style={{
            display: "flex", alignItems: "center", gap: "8px", padding: "8px 10px",
            borderRadius: "8px", border: "none", cursor: "pointer",
            background: view === n.id ? "#D6EEDD" : "transparent",
            color: view === n.id ? "#2D7D46" : "#607060", fontFamily: "inherit",
            fontSize: "12px", fontWeight: "700", marginBottom: "2px", textAlign: "left",
            borderLeft: view === n.id ? "3px solid #2D7D46" : "3px solid transparent",
          }}><span>{n.icon}</span>{n.label}</button>
        ))}

        <div style={{ marginTop: "auto", fontSize: "10px", color: "#4A5E4A", lineHeight: "1.8" }}>
          <div style={{ color: "#4A5E4A", marginBottom: "4px" }}>機能一覧</div>
          <div>📄 PDF自動生成</div>
          <div>✍️ クラウドサイン連携</div>
          <div>🔏 GMOサイン連携</div>
          <div>📜 遺言状 + 公証役場連携</div>
          <div>✅ タスク管理</div>
          <div>💾 データ永続保存</div>
          <div>🪪 マイナ逝去判定</div>
          <div style={{ marginTop: "8px", color: "#7A947A" }}>v5.0.0 β · © 2026 LifeFlow</div>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div style={{ flex: 1, padding: "26px", overflowY: "auto", maxHeight: "100vh" }}>
        {mode === "lawyer" && (
          <>
            {!selectedClient && view === "dashboard" && <Dashboard clients={clients} catalog={catalog} mandates={mandates} wills={wills} tasks={tasks} onSelectClient={setSelectedClient} />}
            {selectedClient && (
              <ClientDetail
                client={selectedClient} catalog={catalog} mandates={mandates} settings={settings}
                wills={wills} tasks={tasks}
                onBack={() => setSelectedClient(null)}
                onMandateUpdate={updateMandates}
                onWillUpdate={updateWills}
                onTaskUpdate={updateTasks}
              />
            )}
            {!selectedClient && view === "mandates"  && <MandateManagement catalog={catalog} mandates={mandates} settings={settings} onMandateUpdate={updateMandates} />}
            {!selectedClient && view === "wills"     && <GlobalWillView clients={clients} wills={wills} onWillUpdate={updateWills} onSelectClient={(c) => { setSelectedClient(c); }} />}
            {!selectedClient && view === "tasks"     && <GlobalTaskView clients={clients} tasks={tasks} onTaskUpdate={updateTasks} onSelectClient={(c) => { setSelectedClient(c); }} />}
            {!selectedClient && view === "death"     && <DeathDetection clients={clients} />}
            {!selectedClient && view === "catalog"   && <AdminCatalog catalog={catalog} onCatalogUpdate={updateCatalog} />}
            {!selectedClient && view === "settings"  && <SettingsPage settings={settings} onSettingsUpdate={updateSettings} />}
          </>
        )}
        {mode === "client" && <CustomerPortal catalog={catalog} mandates={mandates} settings={settings} onMandateUpdate={updateMandates} />}
      </div>
    </div>
  );
}
