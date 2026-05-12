import fs from "fs";

async function test() {
  const FORM_ID = "1FAIpQLSftf6L8FSte7npxf8up7dugukrQbkAoL3gg73aHpoPVFYlQ2w";
  
  // 1. Fetch form to get tokens
  console.log("Fetching tokens...");
  const pageRes = await fetch(`https://docs.google.com/forms/d/e/${FORM_ID}/viewform`);
  const html = await pageRes.text();
  const fbzxMatch = html.match(/name="fbzx"\s+value="([^"]+)"/);
  const fbzx = fbzxMatch ? fbzxMatch[1] : "";
  const pageHistoryMatch = html.match(/name="pageHistory"\s+value="([^"]+)"/);
  const pageHistory = pageHistoryMatch ? pageHistoryMatch[1] : "0";
  console.log(`fbzx=${fbzx}, pageHistory=${pageHistory}`);

  // 2. Build payload
  const url = fs.readFileSync("prefill.txt", "utf-8").split("\n")[0].trim();
  const queryString = url.split("?")[1].replace("usp=pp_url&", "");
  
  const params = new URLSearchParams(queryString);
  params.append("fvv", "1");
  params.append("partialResponse", `[null,null,"${fbzx}"]`);
  params.append("pageHistory", pageHistory);
  params.append("fbzx", fbzx);
  
  const FORM_URL = `https://docs.google.com/forms/d/e/${FORM_ID}/formResponse`;
  
  console.log("Submitting...");
  
  const response = await fetch(FORM_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
    redirect: "manual", // Prevent following redirect
  });
  
  console.log("Status:", response.status);
  if (response.status === 400 || response.status === 500) {
      console.log("Error html preview:");
      console.log((await response.text()).substring(0, 500));
  } else {
      console.log("Success!");
  }
}

test();
