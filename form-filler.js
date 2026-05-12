// form-filler.js — Core engine for BBN-consistent Google Form auto-fill
// Form: https://docs.google.com/forms/d/e/1FAIpQLSftf6L8FSte7npxf8up7dugukrQbkAoL3gg73aHpoPVFYlQ2w/viewform

import fs from "fs";

const FORM_ID = "1FAIpQLSftf6L8FSte7npxf8up7dugukrQbkAoL3gg73aHpoPVFYlQ2w";
const FORM_URL = `https://docs.google.com/forms/d/e/${FORM_ID}/formResponse`;
const VIEW_URL = `https://docs.google.com/forms/d/e/${FORM_ID}/viewform`;

// ─── Entry ID Map ─────────────────────────────────────────────────────────────
const ENTRY = {
  // Section A: Demographics
  IS_SINH_VIEN:  "entry.513678393",
  NAM_SINH:      "entry.741848526",
  GIOI_TINH:     "entry.799873915",
  TRUONG:        "entry.496832596",
  KHU_VUC:       "entry.254869487",
  THU_NHAP:      "entry.2026182688",
  TAN_SUAT_MUA:  "entry.333207981",
  DA_TUNG_DUNG:  "entry.98606243",
  KENH_TIM_KIEM: "entry.20804400",

  // Section C: Open questions
  OPEN1: "entry.1256152699",
  OPEN2: "entry.859624656",
};

// 11 Groups * 4 sub-questions = 44 Grid entries
const LIKERT_GROUPS = {
  KNO: ["entry.1649442469", "entry.1807090098", "entry.1413820446", "entry.223069934"],
  ENV: ["entry.1399023153", "entry.355934408", "entry.629891471", "entry.1167205811"],
  ECO: ["entry.1641789871", "entry.1440750140", "entry.272988041", "entry.2030534935"],
  TRU: ["entry.1380805790", "entry.2139735432", "entry.2080618765", "entry.514408111"],
  RISK: ["entry.1066635317", "entry.2082788570", "entry.469204157", "entry.536231182"],
  ATT: ["entry.170330108", "entry.1689713540", "entry.271277725", "entry.1591086710"],
  SN: ["entry.2073495303", "entry.1351188575", "entry.765243740", "entry.1634519395"],
  DIG: ["entry.531997947", "entry.240443559", "entry.802226887", "entry.693068880"],
  UNI: ["entry.1217642570", "entry.247456635", "entry.514207268", "entry.1489487562"],
  PBC: ["entry.1607342105", "entry.478043345", "entry.1095696710", "entry.945965431"],
  INT: ["entry.1457230964", "entry.1633405002", "entry.701149799", "entry.1695904094"]
};

// ─── Utility Functions ────────────────────────────────────────────────────────

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function gaussianNoise(mean = 0, stddev = 0.5) {
  const u = 1 - Math.random();
  const v = 1 - Math.random();
  return mean + stddev * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function likertValue(range, noiseLevel = 1) {
  const [min, max] = range;
  const center = (min + max) / 2;
  const noise = noiseLevel === 0 ? 0 : gaussianNoise(0, noiseLevel * 0.4);
  const raw = center + noise + (Math.random() - 0.5) * (max - min);
  return clamp(Math.round(raw), 1, 5); // Ensure bounded to 1-5
}

function getLikertString(val) {
  const map = {
    1: 'Hoàn toàn không đồng ý',
    2: 'Không đồng ý',
    3: 'Bình thường',
    4: 'Đồng ý',
    5: 'Hoàn toàn đồng ý'
  };
  return map[val] || 'Bình thường';
}

function loadOpenAnswers(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const content = fs.readFileSync(filePath, "utf-8");
    const lines = content.split("\n").map(l => l.trim());
    // Lọc bỏ dòng trống cuối cùng do ấn Enter dư
    if (lines.length > 0 && lines[lines.length - 1] === "") {
        lines.pop();
    }
    
    if (lines.length === 0) return null; // Nếu file rỗng hoàn toàn, dùng placeholder

    // Cho phép dùng [TRỐNG] để đại diện cho việc bỏ qua không trả lời
    return lines.map(l => {
        if (l.toUpperCase() === "[TRỐNG]" || l.toUpperCase() === "[BLANK]") return "";
        return l;
    });
  } catch {
    return null;
  }
}

const USED_FILE = "logs/used_answers.json";

function loadUsedAnswers() {
  try {
    if (!fs.existsSync(USED_FILE)) return {};
    return JSON.parse(fs.readFileSync(USED_FILE, "utf-8"));
  } catch {
    return {};
  }
}

function saveUsedAnswers(data) {
  try {
    fs.writeFileSync(USED_FILE, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error("Failed to save used answers:", e);
  }
}

export class RandomBag {
  constructor(items, key = null) {
    this.key = key;
    if (!items || items.length === 0) {
      this.valid = false;
      return;
    }
    this.valid = true;
    this.allTexts = items.filter(x => x !== "");
    this.blanks = items.filter(x => x === "");
    this.blankProb = items.length > 0 ? this.blanks.length / items.length : 0;
    this.reshuffle();
  }
  
  reshuffle() {
    let available = [...this.allTexts];
    
    if (this.key) {
      const usedData = loadUsedAnswers();
      const usedForThisKey = usedData[this.key] || [];
      
      // Filter out used items
      let filtered = available.filter(x => !usedForThisKey.includes(x));
      
      // ROTATION LOGIC: If nothing left, clear used list and start over
      if (filtered.length === 0 && available.length > 0) {
        console.log(`[RandomBag] Rotating pool for ${this.key}...`);
        usedData[this.key] = [];
        saveUsedAnswers(usedData);
        filtered = available;
      }
      available = filtered;
    }

    this.texts = available;
    for (let i = this.texts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.texts[i], this.texts[j]] = [this.texts[j], this.texts[i]];
    }
  }

  draw() {
    if (!this.valid) return "";
    
    if (this.allTexts.length === 0 || Math.random() < this.blankProb) {
      return "";
    }
    
    if (this.texts.length === 0) {
      this.reshuffle();
    }
    
    const item = this.texts.pop();
    
    // Save to used list for persistence
    if (this.key && item) {
      const usedData = loadUsedAnswers();
      if (!usedData[this.key]) usedData[this.key] = [];
      if (!usedData[this.key].includes(item)) {
        usedData[this.key].push(item);
        saveUsedAnswers(usedData);
      }
    }
    
    return item;
  }
}


// ─── Response Generator ───────────────────────────────────────────────────────

export function generateResponse(profile, openQ1Pool, openQ2Pool, noiseLevel = 1) {
  const d = profile.demographics;
  const l = profile.likert;
  const params = new URLSearchParams();

  // ── Demographics ──
  params.append(ENTRY.IS_SINH_VIEN, d.isSinhVien);
  params.append(ENTRY.NAM_SINH, String(randInt(d.namSinh[0], d.namSinh[1])));
  params.append(ENTRY.GIOI_TINH, randChoice(d.gioiTinh));
  params.append(ENTRY.TRUONG, randChoice(d.truong));
  params.append(ENTRY.KHU_VUC, randChoice(d.khuVuc));
  params.append(ENTRY.THU_NHAP, randChoice(d.thuNhap));
  params.append(ENTRY.TAN_SUAT_MUA, randChoice(d.tanSuatMua));

  const daTungDung = randChoice(d.daTungDung);
  for (const val of daTungDung) params.append(ENTRY.DA_TUNG_DUNG, val);

  const kenhTimKiem = randChoice(d.kenhTimKiem);
  for (const val of kenhTimKiem) params.append(ENTRY.KENH_TIM_KIEM, val);

  // ── Likert Scales ──
  for (const [group, entryIds] of Object.entries(LIKERT_GROUPS)) {
    const range = l[group] || [3, 3];
    for (const entryId of entryIds) {
      const numVal = likertValue(range, noiseLevel);
      params.append(entryId, getLikertString(numVal));
    }
  }

  // ── Open Questions ──
  if (openQ1Pool) {
    const ans = typeof openQ1Pool.draw === 'function' ? openQ1Pool.draw() : randChoice(openQ1Pool);
    if (ans !== "") params.append(ENTRY.OPEN1, ans);
  } else {
    params.append(ENTRY.OPEN1, generatePlaceholderOpen1(profile));
  }

  if (openQ2Pool) {
    const ans = typeof openQ2Pool.draw === 'function' ? openQ2Pool.draw() : randChoice(openQ2Pool);
    if (ans !== "") params.append(ENTRY.OPEN2, ans);
  } else {
    params.append(ENTRY.OPEN2, generatePlaceholderOpen2(profile));
  }

  return params;
}

function generatePlaceholderOpen1(profile) {
  const pool = {
    p1: ["Lo ngại về chất lượng không đồng đều", "Khó biết xuất xứ sản phẩm", "Thời gian tìm kiếm lâu hơn đồ mới"],
    p2: ["Lo vệ sinh không đảm bảo", "Sợ bị lừa khi mua online", "Không biết mua ở đâu uy tín", "Sợ đồ không vừa cỡ"],
    p3: ["Không chắc chất lượng thực tế như hình", "Khó tìm size phù hợp", "Lo ngại về độ bền"],
    p4: ["Chưa có thông tin đầy đủ", "Còn phân vân về giá trị thực sự", "Chưa biết kênh mua uy tín"],
  };
  return randChoice(pool[profile.id] || pool.p4);
}

function generatePlaceholderOpen2(profile) {
  const pool = {
    p1: ["Nâng cao ý thức bảo vệ môi trường", "Nhiều shop thrift uy tín hơn", "Tổ chức nhiều sự kiện swap/thrift hơn"],
    p2: ["Cam kết vệ sinh và chất lượng rõ ràng hơn", "Chính sách đổi trả linh hoạt", "Giá rẻ hơn nữa và có deal hấp dẫn"],
    p3: ["Thêm nhiều content review thực tế trên TikTok", "Influencer chia sẻ nhiều hơn về thrift", "Nền tảng chuyên về thrift như app riêng"],
    p4: ["Thông tin rõ ràng và minh bạch hơn", "Trải nghiệm thử/mua dễ dàng hơn", "Bảo đảm về chất lượng sản phẩm"],
  };
  return randChoice(pool[profile.id] || pool.p4);
}

// ─── Fetch Tokens ─────────────────────────────────────────────────────────────
async function fetchTokens() {
  try {
    const res = await fetch(VIEW_URL);
    const html = await res.text();
    const fbzxMatch = html.match(/name="fbzx"\s+value="([^"]+)"/);
    const pageHistoryMatch = html.match(/name="pageHistory"\s+value="([^"]+)"/);
    return {
      fbzx: fbzxMatch ? fbzxMatch[1] : "",
      pageHistory: pageHistoryMatch ? pageHistoryMatch[1] : "0"
    };
  } catch (e) {
    return { fbzx: "", pageHistory: "0" };
  }
}

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

// ─── Form Submitter ───────────────────────────────────────────────────────────
export async function submitResponse(params, tokens) {
  params.append("fvv", "1");
  params.append("partialResponse", `[null,null,"${tokens.fbzx}"]`);
  params.append("pageHistory", tokens.pageHistory);
  params.append("fbzx", tokens.fbzx);

  const response = await fetch(FORM_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
    body: params.toString(),
    redirect: "manual",
  });
  
  if (response.status === 400 || response.status === 500) {
     const text = await response.text();
     // Extract error if possible
     throw new Error(`Google Forms rejected (Status ${response.status})`);
  }
  return response.status === 302 || response.status === 200;
}

// ─── Batch Runner ─────────────────────────────────────────────────────────────
export async function runBatch({
  profiles,
  totalCount,
  noiseWeights = null,
  delayMin = 1000,
  delayMax = 3000,
  onProgress = null,
  abortSignal = null,
}) {
  const q1Pool = loadOpenAnswers("open-q1.txt");
  const q2Pool = loadOpenAnswers("open-q2.txt");
  const q1Bag = q1Pool ? new RandomBag(q1Pool, "q1") : null;
  const q2Bag = q2Pool ? new RandomBag(q2Pool, "q2") : null;

  const tokens = await fetchTokens();

  const totalWeight = profiles.reduce((s, p) => s + p.weight, 0);
  
  // Calculate total noise weight for sampling
  const noiseEntries = noiseWeights ? Object.entries(noiseWeights).map(([val, w]) => ({ val: Number(val), weight: w })) : null;
  const totalNoiseWeight = noiseEntries ? noiseEntries.reduce((s, n) => s + n.weight, 0) : 0;

  const results = [];
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < totalCount; i++) {
    if (abortSignal?.aborted) break;

    const profile = weightedRandom(profiles, totalWeight);
    
    // Pick noise level based on distribution
    let noiseLevel = 1;
    if (noiseEntries) {
      noiseLevel = weightedRandom(noiseEntries, totalNoiseWeight).val;
    }

    let success = false;
    let error = null;
    try {
      const params = generateResponse(profile, q1Bag, q2Bag, noiseLevel);
      success = await submitResponse(params, tokens);
    } catch (e) {
      error = e.message;
    }

    if (success) successCount++; else failCount++;

    const result = {
      index: i + 1,
      profileId: profile.id,
      profileName: profile.name,
      noiseLevel, // Log the noise level used
      success,
      error,
      timestamp: new Date().toISOString(),
    };
    results.push(result);

    if (onProgress) onProgress({ current: i + 1, total: totalCount, result, successCount, failCount });

    if (i < totalCount - 1) {
      const jitter = randInt(delayMin, delayMax);
      await sleep(Math.max(300, jitter));
    }
  }

  return { results, successCount, failCount };
}

function weightedRandom(profiles, totalWeight) {
  let r = Math.random() * totalWeight;
  for (const p of profiles) {
    r -= p.weight;
    if (r <= 0) return p;
  }
  return profiles[profiles.length - 1];
}
