import fs from "fs";

function filterShortest() {
    const content = fs.readFileSync("50 cau.txt", "utf-8");
    const parts = content.split("### Danh sách 50 câu C2");
    
    const c1Text = parts[0];
    const c2Text = parts[1];
    
    function extractAll(text) {
        const lines = text.split("\n");
        const results = [];
        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith("* ")) {
                results.push(trimmed.substring(2).trim());
            }
        }
        return results;
    }
    
    const c1All = extractAll(c1Text);
    const c2All = extractAll(c2Text);
    
    // Sort by length and take top 25
    const c1Shortest = c1All.sort((a, b) => a.length - b.length).slice(0, 25);
    const c2Shortest = c2All.sort((a, b) => a.length - b.length).slice(0, 25);
    
    // Append to open-q1.txt
    if (fs.existsSync("open-q1.txt")) {
        const q1 = fs.readFileSync("open-q1.txt", "utf-8");
        fs.writeFileSync("open-q1.txt", q1.trim() + "\n" + c1Shortest.join("\n"));
    }
    
    // Append to open-q2.txt
    if (fs.existsSync("open-q2.txt")) {
        const q2 = fs.readFileSync("open-q2.txt", "utf-8");
        fs.writeFileSync("open-q2.txt", q2.trim() + "\n" + c2Shortest.join("\n"));
    }
    
    console.log(`Added 25 shortest sentences to open-q1.txt and open-q2.txt`);
}

filterShortest();
