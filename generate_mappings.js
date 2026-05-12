import fs from "fs";

async function generate() {
  const FORM_ID = "1FAIpQLSftf6L8FSte7npxf8up7dugukrQbkAoL3gg73aHpoPVFYlQ2w";
  const res = await fetch(`https://docs.google.com/forms/d/e/${FORM_ID}/viewform`);
  const html = await res.text();
  const match = html.match(/var FB_PUBLIC_LOAD_DATA_ = (\[.*?\]);\s*<\/script>/);
  const data = JSON.parse(match[1]);
  const items = data[1][1];
  
  const entries = {};
  const options = {};
  const likertGroups = {};
  let currentLikertIndex = 0;
  const LIKERT_NAMES = ["KNO", "ENV", "ECO", "TRU", "RISK", "ATT", "SN", "DIG", "UNI", "PBC", "INT"];

  items.forEach(item => {
     if (!item[4]) return; 
     const title = item[1];
     if (item[4].length > 1) { // Grid
         const groupName = LIKERT_NAMES[currentLikertIndex];
         likertGroups[groupName] = item[4].map(subQ => "entry." + subQ[0]);
         currentLikertIndex++;
     } else {
         const qData = item[4][0];
         const entryId = "entry." + qData[0];
         
         if (title.includes("sinh viên")) entries.IS_SINH_VIEN = entryId;
         else if (title.includes("Năm sinh")) entries.NAM_SINH = entryId;
         else if (title.includes("Giới tính")) { entries.GIOI_TINH = entryId; options.GIOI_TINH = qData[1].map(o => o[0]); }
         else if (title.includes("trường nào")) { entries.TRUONG = entryId; options.TRUONG = qData[1].map(o => o[0]); }
         else if (title.includes("Khu vực")) { entries.KHU_VUC = entryId; options.KHU_VUC = qData[1].map(o => o[0]); }
         else if (title.includes("Thu nhập")) { entries.THU_NHAP = entryId; options.THU_NHAP = qData[1].map(o => o[0]); }
         else if (title.includes("tần suất")) { entries.TAN_SUAT_MUA = entryId; options.TAN_SUAT_MUA = qData[1].map(o => o[0]); }
         else if (title.includes("thời trang tuần hoàn nào")) { entries.DA_TUNG_DUNG = entryId; options.DA_TUNG_DUNG = qData[1].map(o => o[0]); }
         else if (title.includes("tiếp cận qua kênh nào")) { entries.KENH_TIM_KIEM = entryId; options.KENH_TIM_KIEM = qData[1].map(o => o[0]); }
         else if (title.includes("C1")) entries.OPEN1 = entryId;
         else if (title.includes("C2")) entries.OPEN2 = entryId;
     }
  });

  fs.writeFileSync("extracted_mappings.json", JSON.stringify({ entries, options, likertGroups }, null, 2));
}
generate();
