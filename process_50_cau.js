import fs from "fs";

function processFile() {
    const content = fs.readFileSync("50 cau.txt", "utf-8");
    const parts = content.split("### Danh sách 50 câu C2");
    
    const c1Text = parts[0];
    const c2Text = parts[1];
    
    function extractAndShorten(text) {
        const lines = text.split("\n");
        const results = [];
        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith("* ")) {
                let paragraph = trimmed.substring(2).trim();
                // Extract first sentence
                let firstSentence = paragraph;
                const dotIndex = paragraph.indexOf(". ");
                if (dotIndex !== -1) {
                    firstSentence = paragraph.substring(0, dotIndex + 1);
                } else if (paragraph.length > 150) {
                     // truncate if too long
                     firstSentence = paragraph.substring(0, 150) + "...";
                }
                results.push(firstSentence);
            }
        }
        return results;
    }
    
    const c1List = extractAndShorten(c1Text);
    const c2List = extractAndShorten(c2Text);
    
    // Append to open-q1.txt
    const existingQ1 = fs.existsSync("open-q1.txt") ? fs.readFileSync("open-q1.txt", "utf-8") : "";
    const newQ1 = existingQ1.trim() + "\n" + c1List.join("\n");
    fs.writeFileSync("open-q1.txt", newQ1);
    
    // Append to open-q2.txt
    const existingQ2 = fs.existsSync("open-q2.txt") ? fs.readFileSync("open-q2.txt", "utf-8") : "";
    const newQ2 = existingQ2.trim() + "\n" + c2List.join("\n");
    fs.writeFileSync("open-q2.txt", newQ2);
    
    console.log(`Added ${c1List.length} shortened sentences to open-q1.txt`);
    console.log(`Added ${c2List.length} shortened sentences to open-q2.txt`);
}

processFile();
