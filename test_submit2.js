import fs from "fs";

async function test() {
  const url = fs.readFileSync("prefill.txt", "utf-8").split("\n")[0].trim();
  const queryString = url.split("?")[1];
  let paramsStr = queryString.replace("usp=pp_url&", "");
  
  const FORM_ID = "1FAIpQLSftf6L8FSte7npxf8up7dugukrQbkAoL3gg73aHpoPVFYlQ2w";
  
  // Fetch fbzx
  const pageRes = await fetch(`https://docs.google.com/forms/d/e/${FORM_ID}/viewform`);
  const html = await pageRes.text();
  const fbzxMatch = html.match(/name="fbzx" value="([^"]+)"/);
  const fbzx = fbzxMatch ? fbzxMatch[1] : "";
  const pageHistoryMatch = html.match(/name="pageHistory" value="([^"]+)"/);
  const pageHistory = pageHistoryMatch ? pageHistoryMatch[1] : "0";
  
  // Usually pageHistory needs to list all pages. Let's extract total pages.
  // We can just try pageHistory=0,1,2,3,4
  paramsStr += `&fvv=1&pageHistory=0,1,2,3,4&fbzx=${fbzx}`;
  
  const FORM_URL = `https://docs.google.com/forms/d/e/${FORM_ID}/formResponse`;
  
  console.log("Submitting with fbzx and pageHistory...");
  console.log(paramsStr.substring(0, 100) + "...");
  
  const response = await fetch(FORM_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
    body: paramsStr,
    redirect: "manual",
  });
  
  console.log("Status:", response.status);
  const text = await response.text();
  if (response.status === 400) {
     console.log("Error html includes 'Tất cả các câu hỏi bắt buộc chưa được trả lời'?", text.includes("bắt buộc"));
     
     // save text to debug
     fs.writeFileSync("error.html", text);
  }
}

test();
