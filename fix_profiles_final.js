import fs from "fs";

function fixProfiles() {
    const raw = fs.readFileSync("profiles.json", "utf-8");
    let json = JSON.parse(raw);
    json.profiles.forEach(p => {
        // Fix KHU_VUC
        p.demographics.khuVuc = p.demographics.khuVuc.map(v => {
            if (v.includes("Khu vực phía Bắc: Cầu Giấy")) return "Khu vực phía Tây: Cầu Giấy, Nam Từ Liêm, Bắc Từ Liêm, Thanh Xuân";
            return v;
        });

        // Fix KENH_TIM_KIEM
        p.demographics.kenhTimKiem = p.demographics.kenhTimKiem.map(arr => arr.map(v => {
            if (v === "TikTok/Instagram/YouTube (video/reels)") return "TikTok/Instagram";
            if (v === "Không tìm kiếm thông tin") return "Chưa từng mua/sử dụng";
            return v;
        }));
    });
    fs.writeFileSync("profiles.json", JSON.stringify(json, null, 2));
}

fixProfiles();
