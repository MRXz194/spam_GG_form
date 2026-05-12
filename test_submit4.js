import { generateResponse } from "./form-filler.js";
import fs from "fs";

const profiles = JSON.parse(fs.readFileSync("profiles.json", "utf-8")).profiles;
const profile = profiles[0]; // test profile

const FORM_ID = "1FAIpQLSftf6L8FSte7npxf8up7dugukrQbkAoL3gg73aHpoPVFYlQ2w";
const VIEW_URL = `https://docs.google.com/forms/d/e/${FORM_ID}/viewform`;
const FORM_URL = `https://docs.google.com/forms/d/e/${FORM_ID}/formResponse`;

async function test() {
  // Fetch tokens
  const res = await fetch(VIEW_URL);
  const html = await res.text();
  const fbzxMatch = html.match(/name="fbzx"\s+value="([^"]+)"/);
  const pageHistoryMatch = html.match(/name="pageHistory"\s+value="([^"]+)"/);
  const tokens = {
      fbzx: fbzxMatch ? fbzxMatch[1] : "",
      pageHistory: pageHistoryMatch ? pageHistoryMatch[1] : "0"
  };

  const params = generateResponse(profile, ["open 1"], ["open 2"], 0);
  
  params.append("fvv", "1");
  params.append("partialResponse", `[null,null,"${tokens.fbzx}"]`);
  params.append("pageHistory", tokens.pageHistory);
  params.append("fbzx", tokens.fbzx);

  console.log("Submitting with body length:", params.toString().length);
  
  const response = await fetch(FORM_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
    body: params.toString(),
    redirect: "manual",
  });
  
  console.log("Status:", response.status);
  const text = await response.text();
  fs.writeFileSync("error4.html", text);
  console.log("Wrote error4.html");
}

test();
