import fs from "fs";

const c1Long = [
  "Thật sự thì rào cản lớn nhất của mình không phải là sợ bẩn hay gì đâu, mà chủ yếu là do mình chưa tìm được những shop uy tín có phong cách hợp với mình. Lâu lâu thấy mấy bạn trên mạng mặc đồ si upcycle trông rất ngầu nhưng lúc tự đi mua thì lại bị ngợp vì không biết phối đồ sao cho hợp dáng, mua về lại sợ vứt xó thì phí tiền lắm.",
  "Một điều khiến mình chần chừ nhất khi mua đồ vintage là form đồ của Tây thường bị quá khổ so với form người Việt mình, lúc mua trên mạng nhìn ảnh người mẫu mặc thì đẹp slay các kiểu nhưng lúc mình mặc vào thì lại như bơi trong áo, mà mua online thì đâu có cho đổi trả dễ dàng đâu.",
  "Hồi mới bắt đầu tập tành mua đồ si, mình bị chém giá khá đau vì thiếu kinh nghiệm định giá đồ. Nhiều shop cứ gắn mác 'vintage 90s' rồi hét giá trên trời cho một chiếc áo thun bình thường bị phai màu, từ đợt đó mình cũng e dè hẳn và toàn đợi Shopee sale để mua đồ mới cho nhanh gọn lẹ.",
  "Điểm trừ lớn nhất là mùi đặc trưng của hàng thùng thật sự rất khó xử lý triệt để, nhất là vào những ngày Hà Nội thời tiết nồm ẩm thì giặt xong phơi cả tuần vẫn có mùi ngai ngái. Mình ở ký túc xá lại không có máy sấy quần áo chuyên dụng nên đành chịu thua luôn, không dám mua nữa.",
  "Đồ upcycle thì nhìn rất nghệ và có gu thật, nhưng ngặt nỗi giá thành hiện tại của những món đồ đó lại quá đắt đỏ so với ngân sách của một sinh viên như mình. Mình muốn sống xanh, muốn tiêu dùng bền vững nhưng thực tế thì chiếc ví của mình lại không cho phép mình theo đuổi phong cách đó.",
  "Mình rất lười cái khoản phải lặn lội đi tìm các khu chợ đồ cũ ở xa, rồi lại phải chen chúc trong những không gian chật hẹp, nóng nực không có điều hòa để bới từng cái áo một. Mất cả buổi chiều có khi chả tìm được món nào ưng ý, thà nằm nhà lướt app đặt hàng cho xong.",
  "Có một nỗi sợ rất vô hình là mình không rõ lai lịch của món đồ đó trước đây ai đã từng mặc, có khi nào họ bị bệnh ngoài da hay gặp vấn đề gì xui xẻo không. Biết là nghĩ thế hơi tâm linh và mê tín nhưng thật sự nó vẫn cản trở tâm lý của mình mỗi khi định chốt đơn một món đồ second-hand.",
  "Thị trường bây giờ vàng thau lẫn lộn quá, mình từng dính chưởng mua phải hàng fake loại 2 loại 3 bị người bán trộn vào chung với lô hàng si. Đối với một người tay ngang không có nhiều kiến thức phân biệt hàng auth thật giả thì đây đúng là một canh bạc nhiều rủi ro luôn á.",
  "Mỗi lần lướt thấy đồ si đẹp thì lại bị kẹt ở khâu thanh toán và vận chuyển. Nhiều seller nhỏ lẻ bắt chuyển khoản trước 100% nhưng lại không có gì bảo đảm là họ sẽ ship hàng đúng mô tả, mình từng bị 'bùng' một lần nên giờ bị mất niềm tin vào mấy shop tự phát kiểu này.",
  "Cảm giác không có bạn bè đi cùng để tư vấn cũng là một cản trở lớn. Đi mua sắm mà đi một mình buồn lắm, không có ai góp ý xem cái áo này mặc có bị già không, màu này có hợp da không, thành ra cứ đứng phân vân mãi rồi cuối cùng lại đi về tay không."
];

const c2Long = [
  "Mình nghĩ các shop bán đồ si nên đầu tư làm hẳn một series video ngắn trên TikTok hoặc Reels hướng dẫn chi tiết cách tự nhận biết chất liệu vải, cách giặt và xử lý mùi hôi tại nhà cho từng loại áo quần. Nếu các bạn làm content chân thật kiểu này thì newbie tụi mình sẽ có thêm kiến thức và tự tin hơn hẳn khi chốt đơn.",
  "Giá như có một nền tảng hoặc ứng dụng riêng biệt giống như Vinted hay Depop ở nước ngoài, nơi mọi người có thể giao dịch đồ second-hand một cách minh bạch, có hệ thống đánh giá uy tín của người bán và có chính sách bảo vệ người mua khi hàng nhận về không đúng như tình trạng mô tả thì tuyệt vời.",
  "Shop nào tinh ý mà mở thêm dịch vụ hỗ trợ giặt sấy, là ủi và xông tinh dầu thơm phức cho quần áo trước khi giao đến tay khách hàng thì đảm bảo mình sẽ ủng hộ dài dài. Thà trả thêm 30k-50k tiền phí dịch vụ vệ sinh mà lúc nhận hàng có thể mặc được ngay còn hơn là mua đồ rẻ rề rồi về tự hì hục giặt tẩy.",
  "Mong là trong tương lai sẽ có nhiều workshop hoặc các buổi sự kiện cộng đồng hướng dẫn kỹ năng upcycle cơ bản, kiểu như cầm tay chỉ việc để biến một chiếc quần jeans cũ thành túi xách chẳng hạn. Sinh viên bọn mình rất thích tự tay làm mấy món đồ độc bản như thế nếu có người hướng dẫn.",
  "Sẽ cực kỳ tiện lợi nếu các tiệm đồ si chịu khó đo sẵn chiều dài, chiều rộng, vòng ngực của sản phẩm bằng centimet rồi ghi thẳng lên phần mô tả thay vì chỉ ghi mỗi cái size trên mác áo. Form đồ cũ mỗi thời mỗi khác, size L của Nhật với size L của Mỹ lệch nhau cả chục phân nên làm vậy sẽ đỡ mất công hỏi đi hỏi lại.",
  "Nếu có một dịch vụ chuyên cho thuê đồ dự tiệc, đi prom hoặc đồ chụp kỷ yếu làm từ chất liệu vintage/upcycle dành riêng cho sinh viên thì chắc chắn sẽ rất hot. Tụi mình thường chỉ mặc những bộ đồ lộng lẫy đó đúng một lần duy nhất rồi cất tủ, mua mới thì lãng phí tiền bạc kinh khủng.",
  "Các bạn chủ shop nên bắt trend làm những bảng phối đồ (lookbook) hoặc cung cấp luôn set đồ mix sẵn (áo kèm quần, phụ kiện) với giá combo ưu đãi. Nhiều khi bọn mình mua một chiếc áo khoác rất đẹp nhưng về nhà lại loay hoay không biết phải mặc với quần gì cho hợp gu nên đành bỏ xó.",
  "Việc tạo ra một cộng đồng Gen Z sẵn sàng chia sẻ các địa chỉ săn đồ si uy tín, các 'hidden gem' trong ngõ ngách Hà Nội là rất cần thiết. Hiện tại mọi người toàn giấu nhẹm đi vì sợ chia sẻ ra thì sẽ có nhiều người đến tranh mất đồ đẹp, làm cho thị trường bị thiếu hụt thông tin trầm trọng.",
  "Mình đề xuất các sàn thương mại điện tử hiện tại nên có thêm một tính năng 'Ví trung gian' dành riêng cho giao dịch đồ cũ. Tức là tiền của người mua sẽ được giữ lại, chỉ khi nào mình nhận được hàng, quay video bóc seal kiểm tra tình trạng đúng như cam kết thì tiền mới được chuyển cho người bán.",
  "Thay vì cứ quảng cáo chung chung là 'sống xanh', 'bảo vệ trái đất', mình nghĩ các thương hiệu thời trang tuần hoàn nên đưa ra những con số cụ thể hơn. Chẳng hạn như đính kèm một cái tag nhỏ ghi rõ 'Chiếc áo này đã giúp tiết kiệm 2000 lít nước', những tiểu tiết như vậy vừa cool ngầu vừa làm cho tụi mình cảm thấy tự hào khi mặc."
];

const q1 = fs.readFileSync("open-q1.txt", "utf-8").split("\n").map(l => l.trim());
const q2 = fs.readFileSync("open-q2.txt", "utf-8").split("\n").map(l => l.trim());

fs.writeFileSync("open-q1.txt", [...q1, ...c1Long].join("\n"));
fs.writeFileSync("open-q2.txt", [...q2, ...c2Long].join("\n"));

console.log("Appended 10 long sentences to each file!");
