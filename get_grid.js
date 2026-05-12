import fs from "fs";

async function test() {
  const FORM_ID = "1FAIpQLSftf6L8FSte7npxf8up7dugukrQbkAoL3gg73aHpoPVFYlQ2w";
  const res = await fetch(`https://docs.google.com/forms/d/e/${FORM_ID}/viewform`);
  const html = await res.text();
  const match = html.match(/var FB_PUBLIC_LOAD_DATA_ = (\[.*?\]);\s*<\/script>/);
  const data = JSON.parse(match[1]);
  const items = data[1][1];
  
  items.forEach(item => {
     if (!item[4] || item[4].length <= 1) return; // Grid
     const firstSubQ = item[4][0];
     // the options are usually in firstSubQ[1]
     if (firstSubQ[1]) {
         console.log(item[1], ":", firstSubQ[1].map(o => o[0]));
     }
  });
}
test();
