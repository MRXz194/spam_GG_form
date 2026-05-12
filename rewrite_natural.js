import fs from "fs";

const q1Natural = [
  "sợ hàng fake trộn vào đồ si",
  "size lộn xộn, mua online hay bị rộng quá hoặc chật quá",
  "form đồ cũ hơi kén người mặc",
  "mua xong mặc không ưng pass lại khó cực",
  "bị lừa mua đớ giá cao lúc mới tập chơi đồ si",
  "mùi đồ si giặt mãi mới hết",
  "đi lội đồ si một mình chán lắm",
  "lười đi lựa, tốn thời gian dã man",
  "mua online không được thử nên hay fail",
  "đồ si dạo này bị độn giá cao quá, chả rẻ xíu nào",
  "upcycle đồ phức tạp, mình không biết may vá",
  "sợ shop nhỏ lừa đảo lúc thanh toán",
  "sợ bẩn dơ",
  "ngại bệnh ngoài da",
  "mặc đồ người khác thấy hơi gợn gợn",
  "sợ bạn bè chê mặc đồ si",
  "mua online sợ đổi trả phiền",
  "mùi ẩm mốc đặc trưng của đồ cũ",
  "phải tới tận nơi bới đồ mới có đồ ngon, quá tốn tgian",
  "mấy khu đồ si nóng, chật, lộn xộn",
  "phụ huynh không cho mặc đồ người chết/đồ cũ",
  "không rành chỗ nào bán uy tín",
  "quần áo thì ngại chứ sách decor thì ok",
  "nhiều lúc săn sale brand mới còn rẻ hơn mua đồ si",
  "không biết cách mix match đồ cho xịn",
  "đồ thrift ở VN form dáng chán, không vibe như Tây",
  "sợ bị mang tiếng keo kiệt",
  "sợ bị dính vía xui từ chủ cũ =)))",
  "phòng nhỏ k có chỗ giặt tẩy đồ si cho kỹ",
  "Hà Nội ít store thrift to và xịn như bên nước ngoài",
  "bước vô tiệm đồ si bị ngợp vì đồ một đống",
  "hỏi tụi bạn mua ở đâu tụi nó giấu như mèo giấu cớt",
  "budget k cho phép, mấy món aesthetic đắt lắm",
  "chưa hiểu đồ upcycle là gì lắm",
  "mua về k biết phối lại vứt xó",
  "chưa từng nghe vụ thuê quần áo hằng ngày",
  "mấy app đồ si VN dùng chán òm",
  "chỉ mua quần áo ngoài, k dám mua đồ sát da",
  "không biết lịch sử cái áo đó ra sao, ngta giặt chưa",
  "so giá thấy chênh k nhiều với đồ mới, nên mua mới cho lẹ",
  "lười đi xa, mấy shop toàn ở tít đâu đâu",
  "mùa nồm giặt đồ si sợ nó hôi rình",
  "k hợp gu vintage",
  "không rành thông tin về bảo vệ MT",
  "jeans thì mua chứ áo mỏng mỏng thì dẹp",
  "đồ đang xài vẫn ổn, chưa có nhu cầu bới đồ si",
  "k có cạ đi lội đồ si chung",
  "tính cả tiền ship, tiền giặt ủi thì có khi đắt hơn đồ mới",
  "đồ cond tệ nhưng shop vẫn gào lên là cond 9/10"
];

const q2Natural = [
  "có hệ thống đánh giá shop chuẩn chỉ thì tốt",
  "lâu lâu mở mấy buổi check auth cho newbie",
  "seller đo size chuẩn cm đi chứ đừng báo size trên tag",
  "có app riêng filter xịn xịn cho đồ si HN",
  "có công cụ gợi ý giá cho đỡ bị hớ",
  "có mấy workshop hướng dẫn cách lội đồ si",
  "shop nhận giặt sạch sẽ thơm tho sẵn thì mua",
  "mở thêm hội chợ đồ si cuối tuần cho sinh viên",
  "có tính năng báo khi có hàng đúng size mình tìm",
  "cho đổi trả 24h thì ngon",
  "shop bớt ảo giá lại",
  "ai đó chỉ cho cách tự upcycle đi",
  "thanh toán qua sàn giữ tiền cho an toàn",
  "k biết nữa",
  "shop có chứng nhận giặt ủi sạch sẽ thì mua",
  "chắc thấy ngta mặc đẹp thì đú theo",
  "đồ si mà trông mới cáu thì mua liền",
  "chính sách đổi trả thoải mái xíu",
  "xử lý dứt điểm cái mùi đồ si dùm",
  "có app xịn xò như shopee thì ok",
  "shop sắp xếp gọn gàng, chia size đàng hoàng",
  "ông bà bớt định kiến đi",
  "có rating chân thực như gg maps",
  "chắc thử mua mũ, túi si trước",
  "giá rẻ hẳn thì mới cân nhắc",
  "có video hướng dẫn từ A-Z cho người mới",
  "shop mix đồ sẵn, chụp lookbook xịn vào",
  "có kể câu chuyện của món đồ thì hay",
  "có dịch vụ thanh tẩy vía đồ si =)))",
  "có dịch vụ giặt ủi riêng rẻ rẻ cho đồ si",
  "làm cái map tổng hợp các địa điểm đồ si ngon HN",
  "shop có người tư vấn phối đồ luôn",
  "mọi ng chia sẻ chỗ mua nhiều hơn đừng giấu nữa",
  "có đồ si rẻ tầm 50k mà vẫn ổn cho sinh viên ngèo",
  "mở mấy lớp hướng dẫn upcycle đồ cũ",
  "chỉ luôn 3 cách phối cho món đồ đó đi",
  "mở dịch vụ cho thuê đồ đi tiệc, đi chơi",
  "làm app đàng hoàng xíu đi",
  "phân loại đồ sạch sẽ, giá cả hợp lý",
  "thông tin trung thực vô, đừng treo đầu dê bán thịt chó",
  "giá cả minh bạch",
  "đồ nhiều và xịn thì tự khắc ngta mua",
  "chia theo mùa và hướng dẫn cách giặt",
  "bán thêm đồ si kiểu casual, workwear",
  "mở shop gần gần mấy khu đại học xíu",
  "đưa mấy con số bảo vệ MT ra cho dễ hình dung",
  "chỉ dẫn cách vệ sinh đồ si",
  "giá phải rẻ hẳn, mua phải tiện",
  "bạn bè tui xài nhiều thì tui đu theo",
  "đưa số liệu cụ thể là mua si tiết kiệm đc bao nhiêu tiền"
];

function rewrite() {
  const q1Lines = fs.readFileSync("open-q1.txt", "utf-8").split("\n").map(l => l.trim());
  const q2Lines = fs.readFileSync("open-q2.txt", "utf-8").split("\n").map(l => l.trim());

  // Keep the first 15 lines (which includes the [TRỐNG] ones and original short answers)
  const newQ1 = [...q1Lines.slice(0, 15), ...q1Natural];
  const newQ2 = [...q2Lines.slice(0, 15), ...q2Natural];

  fs.writeFileSync("open-q1.txt", newQ1.join("\n"));
  fs.writeFileSync("open-q2.txt", newQ2.join("\n"));
  
  console.log("Rewritten open-q1 and open-q2 perfectly!");
}

rewrite();
