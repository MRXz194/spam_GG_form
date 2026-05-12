import fs from "fs";

async function test() {
  const FORM_ID = "1FAIpQLSftf6L8FSte7npxf8up7dugukrQbkAoL3gg73aHpoPVFYlQ2w";
  const response = await fetch(`https://docs.google.com/forms/d/e/${FORM_ID}/viewform`);
  const html = await response.text();
  
  const matches = [...html.matchAll(/<input type="hidden" name="([^"]+)" value="([^"]*)"/g)];
  for (const match of matches) {
      console.log(`${match[1]} = ${match[2]}`);
  }
}

test();
