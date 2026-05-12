import fs from "fs";

const html = fs.readFileSync("error4.html", "utf-8");

const titleMatch = html.match(/<title>(.*?)<\/title>/);
console.log("Title:", titleMatch ? titleMatch[1] : "none");

const errMatches = html.match(/aria-label="[^"]*lỗi[^"]*"/gi);
if (errMatches) {
    console.log("Errors:", errMatches);
}

const reqMatches = html.match(/[^>]*bắt buộc[^<]*/gi);
if (reqMatches) {
    console.log("Required strings:", reqMatches.slice(0, 5));
}
