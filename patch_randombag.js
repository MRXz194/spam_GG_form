import fs from "fs";

let content = fs.readFileSync("form-filler.js", "utf-8");

// Add RandomBag if not exists
if (!content.includes("class RandomBag")) {
    const randomBagCode = `
export class RandomBag {
  constructor(items) {
    if (!items || items.length === 0) {
      this.valid = false;
      return;
    }
    this.valid = true;
    this.blanks = items.filter(x => x === "");
    this.texts = items.filter(x => x !== "");
    this.originalTexts = [...this.texts];
    this.blankProb = items.length > 0 ? this.blanks.length / items.length : 0;
    this.reshuffle();
  }
  
  reshuffle() {
    this.texts = [...this.originalTexts];
    for (let i = this.texts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.texts[i], this.texts[j]] = [this.texts[j], this.texts[i]];
    }
  }

  draw() {
    if (!this.valid) return "";
    
    if (this.originalTexts.length === 0 || Math.random() < this.blankProb) {
      return "";
    }
    
    if (this.texts.length === 0) {
      this.reshuffle();
    }
    return this.texts.pop();
  }
}
`;
    content = content.replace("// ─── Response Generator", randomBagCode + "\n// ─── Response Generator");
}

// Update generateResponse signature and logic
if (content.includes("if (openQ1Pool) {")) {
    content = content.replace(
        /if \(openQ1Pool\) \{\s+const ans = randChoice\(openQ1Pool\);\s+if \(ans !== ""\) params\.append\(ENTRY\.OPEN1, ans\);\s+\} else \{/g,
        `if (openQ1Pool) {
    const ans = typeof openQ1Pool.draw === 'function' ? openQ1Pool.draw() : randChoice(openQ1Pool);
    if (ans !== "") params.append(ENTRY.OPEN1, ans);
  } else {`
    );
}

if (content.includes("if (openQ2Pool) {")) {
    content = content.replace(
        /if \(openQ2Pool\) \{\s+const ans = randChoice\(openQ2Pool\);\s+if \(ans !== ""\) params\.append\(ENTRY\.OPEN2, ans\);\s+\} else \{/g,
        `if (openQ2Pool) {
    const ans = typeof openQ2Pool.draw === 'function' ? openQ2Pool.draw() : randChoice(openQ2Pool);
    if (ans !== "") params.append(ENTRY.OPEN2, ans);
  } else {`
    );
}

// Update runBatch
if (content.includes("const q1Pool = loadOpenAnswers(\"open-q1.txt\");") && !content.includes("new RandomBag(q1Pool)")) {
    content = content.replace(
        /const q1Pool = loadOpenAnswers\("open-q1.txt"\);\s+const q2Pool = loadOpenAnswers\("open-q2.txt"\);/,
        `const q1Pool = loadOpenAnswers("open-q1.txt");
  const q2Pool = loadOpenAnswers("open-q2.txt");
  const q1Bag = q1Pool ? new RandomBag(q1Pool) : null;
  const q2Bag = q2Pool ? new RandomBag(q2Pool) : null;`
    );
}

if (content.includes("const params = generateResponse(profile, q1Pool, q2Pool, noiseLevel);")) {
    content = content.replace(
        /const params = generateResponse\(profile, q1Pool, q2Pool, noiseLevel\);/g,
        `const params = generateResponse(profile, q1Bag, q2Bag, noiseLevel);`
    );
}

fs.writeFileSync("form-filler.js", content);
console.log("Patched form-filler.js");
