import fs from "fs";

async function test() {
  const FORM_ID = "1FAIpQLSftf6L8FSte7npxf8up7dugukrQbkAoL3gg73aHpoPVFYlQ2w";
  const res = await fetch(`https://docs.google.com/forms/d/e/${FORM_ID}/viewform`);
  const html = await res.text();
  
  const match = html.match(/var FB_PUBLIC_LOAD_DATA_ = (\[.*?\]);\s*<\/script>/);
  if (!match) return console.log("Not found data");
  
  const data = JSON.parse(match[1]);
  const items = data[1][1];
  
  items.forEach(item => {
     if (!item[4]) return; 
     const qData = item[4][0];
     // Check if it's a grid. Grid questions usually have multiple items in item[4]
     if (item[4].length > 1) {
         console.log(`Grid Question: ${item[1]}`);
         item[4].forEach(subQ => {
             console.log(`  Sub-Entry: entry.${subQ[0]}, Title: ${subQ[3] ? subQ[3][0] : ''}`);
         });
     } else {
         const entryId = qData[0];
         console.log(`Question: ${item[1]}`);
         console.log(`  Entry: entry.${entryId}`);
         if (qData[1]) {
             console.log(`  Options: ${qData[1].map(o => o[0]).join(" | ")}`);
         }
     }
  });
}

test();
