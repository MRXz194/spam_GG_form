import fs from "fs";

function fixProfiles() {
    const raw = fs.readFileSync("profiles.json", "utf-8");
    let json = JSON.parse(raw);
    json.profiles.forEach(p => {
        // Fix THU_NHAP
        p.demographics.thuNhap = p.demographics.thuNhap.map(v => {
            if (v === "Từ 3–6 triệu đồng") return "3–6 triệu đồng";
            return v;
        });
        
        // Fix KHU_VUC
        p.demographics.khuVuc = p.demographics.khuVuc.map(v => {
            if (v.includes("Khu vực phía Đông: Long Biên")) return "Khu vực phía Đông/Nam: Long Biên, Hoàng Mai, Gia Lâm, Hà Đông";
            if (v.includes("Khu vực phía Nam: Thanh Trì")) return "Khu vực phía Đông/Nam: Long Biên, Hoàng Mai, Gia Lâm, Hà Đông";
            return v;
        });

        // Fix TAN_SUAT_MUA
        p.demographics.tanSuatMua = p.demographics.tanSuatMua.map(v => {
            if (v === "Ít hơn 1 lần/tháng") return "Hiếm khi hoặc gần như không mua";
            return v;
        });
        
        // Fix DA_TUNG_DUNG
        p.demographics.daTungDung = p.demographics.daTungDung.map(arr => arr.map(v => {
            if (v === "Chưa từng") return "Chưa từng sử dụng hình thức nào ở trên";
            if (v === "Mua đồ cũ tại cửa hàng thrift/shop vintage") return "Mua đồ si/đồ thrift/đồ second-hand tại cửa hàng";
            if (v === "Tham gia hội chợ đồ cũ, swap event") return "Trao đổi quần áo/phụ kiện với người khác";
            return v;
        }));
    });
    fs.writeFileSync("profiles.json", JSON.stringify(json, null, 2));
}

fixProfiles();
