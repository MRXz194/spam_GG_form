import fs from "fs";

const profiles = JSON.parse(fs.readFileSync("profiles.json", "utf-8")).profiles;
const mappings = JSON.parse(fs.readFileSync("extracted_mappings.json", "utf-8"));
const formOptions = mappings.options;

let hasError = false;

profiles.forEach(p => {
    const d = p.demographics;
    const check = (key, valArray) => {
        const allowed = formOptions[key];
        valArray.forEach(v => {
            if (!allowed.includes(v)) {
                console.log(`ERROR in profile ${p.id}, key ${key}: Option "${v}" not found. Allowed:`, allowed);
                hasError = true;
            }
        });
    };

    check("GIOI_TINH", d.gioiTinh);
    check("TRUONG", d.truong);
    check("KHU_VUC", d.khuVuc);
    check("THU_NHAP", d.thuNhap);
    check("TAN_SUAT_MUA", d.tanSuatMua);
    
    d.daTungDung.forEach(arr => check("DA_TUNG_DUNG", arr));
    d.kenhTimKiem.forEach(arr => check("KENH_TIM_KIEM", arr));
});

if (!hasError) console.log("All options are perfectly matching!");
