import { submitResponse, generateResponse } from "./form-filler.js";
import fs from "fs";

const profiles = JSON.parse(fs.readFileSync("profiles.json", "utf-8")).profiles;
const profile = profiles[0]; // Profile 1

async function test() {
  const params = generateResponse(profile, ["Test open 1"], ["Test open 2"], 0);
  console.log("Params:", params.toString());
  
  const FORM_ID = "1FAIpQLSftf6L8FSte7npxf8up7dugukrQbkAoL3gg73aHpoPVFYlQ2w";
  const FORM_URL = `https://docs.google.com/forms/d/e/${FORM_ID}/formResponse`;
  
  const response = await fetch(FORM_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "Referer": `https://docs.google.com/forms/d/e/${FORM_ID}/viewform`,
      "Origin": "https://docs.google.com",
    },
    body: params.toString(),
    redirect: "manual",
  });
  
  console.log("Status:", response.status);
  console.log("Headers:", response.headers);
  const text = await response.text();
  console.log("Body length:", text.length);
  if (response.status === 400) {
      console.log("Response Text preview:", text.substring(0, 1000));
  }
}

test();
