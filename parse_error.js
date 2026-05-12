import fs from "fs";

const html = fs.readFileSync("error.html", "utf-8");

// Usually Google forms uses a class like RxsGPe to show required field errors, or class containing "Error"
const errorMatches = html.match(/class="[^"]*RxsGPe[^"]*"[^>]*>([^<]+)/g);
console.log("RxsGPe matches:", errorMatches);

// Let's just find anything with "câu hỏi bắt buộc" or "không hợp lệ"
const lines = html.split('\n');
lines.forEach((line, i) => {
    if (line.includes('Đây là một câu hỏi bắt buộc') || line.includes('trả lời')) {
        // console.log(`Line ${i}: ${line.substring(0, 100)}`);
    }
});

// Let's search for "aria-invalid=\"true\""
const invalidMatches = [...html.matchAll(/aria-invalid="true"/g)];
console.log(`Found ${invalidMatches.length} invalid inputs.`);

// Let's find the titles of invalid inputs
const invalidItems = html.split('aria-invalid="true"');
invalidItems.forEach((part, i) => {
    if (i === 0) return;
    // The title of the question is usually before this part, or within the closest parent.
    // Let's just print a chunk of HTML around it.
    console.log(`\n--- Invalid Item ${i} context ---`);
    console.log(part.substring(0, 200));
});
