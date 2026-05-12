import fs from "fs";

const html = fs.readFileSync("error4.html", "utf-8");

const invalidParts = html.split('aria-invalid="true"');
if (invalidParts.length > 1) {
    for (let i = 1; i < invalidParts.length; i++) {
        // Look backwards for the data-params or aria-label to identify the question
        const before = invalidParts[i-1].slice(-300);
        const match = before.match(/data-params="([^"]+)"/);
        if (match) {
            console.log("Invalid item data-params preview:", match[1].substring(0, 100));
        } else {
            console.log("Invalid item, before context:", before);
        }
    }
} else {
    console.log("No aria-invalid=true found.");
}

// Another way: Look for FreebirdFormviewerViewItemsItemErrorMessage
const errorMsgMatches = [...html.matchAll(/class="[^"]*ErrorMessage[^"]*"[^>]*>([^<]+)/g)];
console.log("Error messages:", errorMsgMatches.map(m => m[1]));
