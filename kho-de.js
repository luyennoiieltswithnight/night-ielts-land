/* Night IELTS — kho-de.js: nhãn tiếng Việt + nhóm + hình cho từng đề Part 2 của bộ dự đoán (dùng ở Kho chuyện).
   Thứ tự đúng bằng thứ tự p2[] trong speaking-forecast.js. Bộ đề quý mới: thêm 1 khối NV_KHO['<id bộ>'];
   đề nào chưa có nhãn thì trang tự hiện tên tiếng Anh. Nhóm: n = người, c = nơi chốn, t = trải nghiệm, d = đồ vật và ý tưởng */
window.NV_KHO = window.NV_KHO || {};
window.NV_KHO.fc2027q1 = [
  ['Gặp một lần mà muốn biết thêm', 'n', 'cafe_talk_couple'], ['Người làm được việc khó', 'n', 'tozan_choujou'], ['Người luôn vui vẻ', 'n', 'kimochi_positive_man_7278'],
  ['Người mê lịch sử', 'n', 'tatemono_hakubutsukan_0978'], ['Người khéo tay', 'n', 'amimono_2098'], ['Người lớn tuổi mình nể', 'n', 'taisyoku_hanataba_old_woman_8316'],
  ['Người làm ăn giỏi', 'n', 'job_supermarket_tenchou_0633'], ['Người nổi tiếng ở chỗ mình', 'n', 'idol_akusyu_3164'], ['Người mê chụp hình', 'n', 'job_cameraman_woman_7407'],
  ['Người giỏi ngoại ngữ', 'n', 'homestay_foreign_8369'], ['Người muốn theo ngành y', 'n', 'iryou_geka_doctor_9077'], ['Người thích trồng cây', 'n', 'flower_hachiue_8681'],
  ['Bạn thời nhỏ', 'n', 'friends_kids_7874'], ['Người làm ở công ty ăn nên làm ra', 'n', 'building_business_office_8788'], ['Người thông minh', 'n', 'tensai_boy'],
  ['Người lớn tuổi có cuộc đời thú vị', 'n', 'roujin_tvdenwa_3970'], ['Ca sĩ mình thích nghe', 'n', 'music_singer_woman_3890'], ['Người ai cũng quý', 'n', 'leader_business_woman_0023'],
  ['Chỗ thiên nhiên gần nhà', 'c', 'ensoku_picnic_people_4244'], ['Thành phố muốn quay lại', 'c', 'tabi_camera_nikki_2648'], ['Chỗ ồn', 'c', 'pose_mimi_fusagu_woman_3508'],
  ['Chỗ đông nghẹt', 'c', 'train_manin_people_8520'], ['Chỗ yên tĩnh', 'c', 'tatemono_tosyokan'], ['Toà nhà cao', 'c', 'building_high2_2931'],
  ['Chỗ chán', 'c', 'hima_taikutsu_3875'], ['Nơi muốn ghé khi rảnh', 'c', 'travel_people_pamphlet_0671'], ['Căn nhà thích ghé mà không muốn ở', 'c', 'bessou_log_house_1326'],
  ['Nhà bạn: thích mà không muốn ở', 'c', 'room_genkan_8677'], ['Chỗ hay tới mà không thích', 'c', 'gyouretsu_6139'], ['Nơi thiên nhiên muốn đến', 'c', 'mori_jungle_0388'],
  ['Chỗ mở nhạc mình không thích', 'c', 'music_noise_1611'], ['Chỗ đi chơi muốn giới thiệu', 'c', 'beach_suna_oshiro_0099'], ['Sông, hồ quan trọng', 'c', 'mizuumi_2340'],
  ['Lần được phục vụ tốt', 't', 'job_sekkyaku_6496'], ['Lần làm việc nhóm', 't', 'business_kyouryoku_2817'], ['Phải nghe chuyện mình không hứng', 't', 'kaisya_chourei_suit_sleep_1431'],
  ['Kỹ năng học hồi nhỏ', 't', 'suiei_pool_0969'], ['Phỏng vấn người nổi tiếng', 't', 'interview_1103'], ['Xem thể thao trực tiếp', 't', 'soccer_stadium_1270'],
  ['Lần kẹt xe rất lâu', 't', 'car_jutai_7414'], ['Tổ chức một dịp vui', 't', 'surprise_party_woman_6210'], ['Lần dậy cực sớm', 't', 'mezamashidokei_2885'],
  ['Cuộc trò chuyện nhớ mãi', 't', 'kaisya_kaiwa_communication_6867'], ['Để dành tiền mua đồ', 't', 'chokin_woman_3559'], ['Buổi tối vui với bạn bè', 't', 'party_boygirl_4337'],
  ['Tiệc sau một dịp đặc biệt', 't', 'party_formal_rissyoku_9990'], ['Nhắn mà không ai trả lời', 't', 'computer_message_app_8762'], ['Buổi đi chơi ít tốn tiền', 't', 'kouen_oyako_4302'],
  ['Lần đổi một quyết định quan trọng', 't', 'magari_michi_5475'], ['Quyết định đúng, thấy vui', 't', 'mokuhyou_tassei_woman_8215'], ['Quyết định nhờ người khác giúp', 't', 'friends_hagemasu_man_3479'],
  ['Thay đổi gần đây', 't', 'yaruki_moeru_businesswoman_3231'], ['Lần đổi suy nghĩ', 't', 'kangaeruhito_1840'], ['Mục tiêu dài hạn', 'd', 'goal_tape_2503'],
  ['Việc làm hoài mà phí thời gian', 't', 'nagara_smartphone_tv_okashi_woman_7029'], ['Món ăn ngày lễ', 'd', 'family_syokutaku_6947'], ['Phim ít thích nhất', 'd', 'building_cinema_7300'],
  ['Câu chuyện có con vật', 'd', 'book_inu_yomu_0009'], ['Quảng cáo có người nổi tiếng', 'd', 'tv_shopping_tsuuhan_7374'], ['Sự cố công nghệ', 't', 'computer_error_bluescreen_2350'],
  ['Video thú vị trên mạng', 'd', 'douga_haishin_youtuber_1754'], ['Bài báo về sức khoẻ', 'd', 'salad_7586'], ['Phát minh giúp ích cho mình', 'd', 'denkyuu_on'],
  ['Người dạy mình kỹ năng mới', 'n', 'sensei_homeru_2516'], ['Lần xem phỏng vấn người nổi tiếng', 't', 'tv_show_9659'], ['Người ăn mặc lạ', 'n', 'fashion_bukabuka_1686']
];
window.NV_KHO.fc2026q3 = [
  ['Người làm được việc khó', 'n', 'tozan_choujou'], ['Chỗ mở nhạc mình không thích', 'c', 'music_noise_1611'], ['Quảng cáo có người nổi tiếng', 'd', 'tv_shopping_tsuuhan_7374'],
  ['Nơi muốn ghé khi rảnh', 'c', 'travel_people_pamphlet_0671'], ['Để dành tiền mua đồ', 't', 'chokin_woman_3559'], ['Người nổi tiếng ở chỗ mình', 'n', 'idol_akusyu_3164'],
  ['Kỹ năng học hồi nhỏ', 't', 'suiei_pool_0969'], ['Lần cúp điện', 't', 'kaden_kaichu_dentou_6755'], ['Thành phố muốn quay lại', 'c', 'tabi_camera_nikki_2648'],
  ['Phỏng vấn người nổi tiếng', 't', 'interview_1103'], ['Người mê chụp hình', 'n', 'job_cameraman_woman_7407'], ['Chỗ yên tĩnh', 'c', 'tatemono_tosyokan'],
  ['Món quà muốn mua cho bạn', 'd', 'present_tanoshimi_3406'], ['Buổi tối vui với bạn bè', 't', 'party_boygirl_4337'], ['Lần thấy tự hào', 't', 'trophy_school_boy'],
  ['Phải nghe chuyện mình không hứng', 't', 'kaisya_chourei_suit_sleep_1431'], ['Gặp một lần mà muốn biết thêm', 'n', 'cafe_talk_couple'], ['Người mê lịch sử', 'n', 'tatemono_hakubutsukan_0978'],
  ['Quãng đường dài hay đi mà ngán', 't', 'bus_kousoku_choukyori_0300'], ['Khoá học ấn tượng', 't', 'jugyou_fukei_3019'], ['Lần được phục vụ tốt', 't', 'job_sekkyaku_6496'],
  ['Việc làm hoài mà phí thời gian', 't', 'nagara_smartphone_tv_okashi_woman_7029'], ['Chỗ đông nghẹt', 'c', 'train_manin_people_8520'], ['Cái bánh kem đáng nhớ', 'd', 'wedding_anniversary_cake_3100'],
  ['Toà nhà cao', 'c', 'building_high2_2931'], ['Lần dậy cực sớm', 't', 'mezamashidokei_2885'], ['Luật mới muốn có', 'd', 'saiban_no_gavel'],
  ['Người thích trồng cây', 'n', 'flower_hachiue_8681'], ['Bạn thời nhỏ', 'n', 'friends_kids_7874'], ['Kế hoạch phải đổi', 't', 'fashion_raincoat_amagappa_2312'],
  ['Món quà đã tặng', 'd', 'present_box_3084'], ['Tiệc sau một dịp đặc biệt', 't', 'party_formal_rissyoku_9990'], ['Chỗ chán', 'c', 'hima_taikutsu_3875'],
  ['Lần đổi một quyết định lớn', 't', 'magari_michi_5475'], ['Quyết định đúng, thấy vui', 't', 'mokuhyou_tassei_woman_8215'], ['Nhắn mà không ai trả lời', 't', 'computer_message_app_8762'],
  ['Mục tiêu dài hạn', 'd', 'goal_tape_2503'], ['Người luôn vui vẻ', 'n', 'kimochi_positive_man_7278'], ['Người muốn theo ngành y', 'n', 'iryou_geka_doctor_9077'],
  ['Món ăn ngày lễ', 'd', 'family_syokutaku_6947'], ['Xem thể thao trực tiếp', 't', 'soccer_stadium_1270'], ['Chỗ đi chơi muốn giới thiệu', 'c', 'beach_suna_oshiro_0099'],
  ['Người khéo tay', 'n', 'amimono_2098'], ['Quyết định quan trọng', 't', 'wakaremichi_woman_5004'], ['Người lớn tuổi mình nể', 'n', 'taisyoku_hanataba_old_woman_8316'],
  ['Chỗ ồn', 'c', 'pose_mimi_fusagu_woman_3508'], ['Chỗ gần thiên nhiên', 'c', 'ensoku_picnic_people_4244'], ['Lần làm việc nhóm', 't', 'business_kyouryoku_2817'],
  ['Thay đổi gần đây', 't', 'yaruki_moeru_businesswoman_3231'], ['Người làm ăn giỏi', 'n', 'job_supermarket_tenchou_0633'], ['Căn nhà thích ghé mà không muốn ở', 'c', 'bessou_log_house_1326'],
  ['Sông, hồ quan trọng', 'c', 'mizuumi_2340'], ['Cách mình học ngoại ngữ', 't', 'study_english_ondoku_6827'], ['Luật bảo vệ môi trường', 'd', 'chikyuu_3664'],
  ['Buổi đi chơi ít tốn tiền', 't', 'kouen_oyako_4302'], ['Tổ chức một dịp vui', 't', 'surprise_party_woman_6210'], ['Người ngăn nắp', 'n', 'cleaning_seiri_9882'],
  ['Bữa ăn lạ', 't', 'food_nabe_3618'], ['Lần kẹt xe rất lâu', 't', 'car_jutai_7414'], ['Phim ít thích nhất', 'd', 'building_cinema_7300'],
  ['Lần đổi suy nghĩ', 't', 'kangaeruhito_1840'], ['Sự cố công nghệ', 't', 'computer_error_bluescreen_2350'], ['Video thú vị trên mạng', 'd', 'douga_haishin_youtuber_1754'],
  ['Câu chuyện có con vật', 'd', 'book_inu_yomu_0009'], ['Người gỡ rối khéo', 'n', 'av/boy_idea'], ['Tin ở địa phương', 'd', 'job_news_caster_woman_9751'], ['Người giỏi ngoại ngữ', 'n', 'homestay_foreign_8369']
];
/* 8 loại chuyện gợi ý: mỗi loại thường mở được các đề trong "de" (số thứ tự tính từ 0) */
/* Nối đề trùng giữa hai quý: NV_KHO_QUA[bộ mới] = { tu: bộ trước, de: [đề mới thứ i = đề cũ số mấy, -1 là đề mới hẳn] }.
   Chuyện đã dò và điểm đã có ở đề cũ được mang sang đề trùng, học viên không phải dò lại từ đầu. */
window.NV_KHO_QUA = { fc2027q1: { tu: 'fc2026q3', de: [16,0,37,17,42,44,49,5,10,66,38,27,28,-1,-1,-1,-1,-1,46,8,45,22,11,24,32,3,50,-1,-1,-1,1,41,51,20,47,15,6,9,40,58,55,25,-1,4,13,31,35,54,33,34,-1,48,60,36,21,39,59,63,2,61,62,-1,-1,-1,-1,-1] } };
window.NV_KHO_GOI = {
  fc2027q1: [
    { k: 'nguoi', t: 'Một người lớn tuổi bạn nể', q: ['Người đó là ai, làm gì?', 'Chuyện gì khiến bạn nể?', 'Một chi tiết nhỏ chỉ người đó mới có?'], img: 'taisyoku_hanataba_old_woman_8316', de: [1, 7, 36, 11, 2, 55, 5, 6, 4, 15, 63, 17] },
    { k: 'chuyendi', t: 'Một chuyến đi không như dự tính', q: ['Đi đâu, với ai?', 'Chuyện gì làm kế hoạch phải đổi?', 'Lúc vui nhất là lúc nào?'], img: 'travel_bag_3650', de: [19, 22, 0, 41, 31, 18, 26, 47, 25, 32, 29] },
    { k: 'quyetdinh', t: 'Một lần phải quyết định chuyện lớn', q: ['Lúc đó phải chọn giữa gì với gì?', 'Ai phản đối, ai ủng hộ?', 'Bây giờ nhìn lại thấy sao?'], img: 'wakaremichi_woman_5004', de: [43, 48, 49, 53, 51, 52, 50] },
    { k: 'banthan', t: 'Một đứa bạn thân lâu năm', q: ['Quen nhau từ đâu?', 'Hai đứa hay làm gì?', 'Có lần nào giận nhau hay giúp nhau?'], img: 'friends_man_1377', de: [8, 44, 12, 46, 10, 9, 3, 38, 27, 42, 14, 65] },
    { k: 'suco', t: 'Một lần gặp sự cố mà vẫn xoay được', q: ['Đang làm gì thì gặp chuyện?', 'Ai nghĩ ra cách gỡ?', 'Cuối cùng ra sao?'], img: 'kaden_kaichu_dentou_6755', de: [45, 34, 40, 59, 37, 50, 62] },
    { k: 'choquen', t: 'Một chỗ bạn hay tới', q: ['Chỗ đó ở đâu, trông ra sao?', 'Tới đó để làm gì?', 'Điều thích và điều bực ở đó?'], img: 'cafe_window_1259', de: [30, 33, 21, 23, 20, 24, 28] },
    { k: 'thoiquen', t: 'Một việc tối nào cũng làm', q: ['Làm việc đó từ khi nào?', 'Nó được gì, mất gì?', 'Có lần nào thấy hoặc xem được chuyện hay?'], img: 'sleep_nemurenai_man_0683', de: [58, 54, 60, 56, 57, 61, 64, 16] },
    { k: 'quangduong', t: 'Một quãng đường bạn đi hoài', q: ['Từ đâu tới đâu, đi bằng gì?', 'Lần nào nhớ nhất?', 'Gặp ai trên đường?'], img: 'bus_stand_4543', de: [35, 39, 28] }
  ],
  fc2026q3: [
    { k: 'nguoi', t: 'Một người lớn tuổi bạn nể', q: ['Người đó là ai, làm gì?', 'Chuyện gì khiến bạn nể?', 'Một chi tiết nhỏ chỉ người đó mới có?'], img: 'taisyoku_hanataba_old_woman_8316', de: [0, 5, 6, 23, 27, 37, 39, 44, 49, 42, 56] },
    { k: 'chuyendi', t: 'Một chuyến đi không như dự tính', q: ['Đi đâu, với ai?', 'Chuyện gì làm kế hoạch phải đổi?', 'Lúc vui nhất là lúc nào?'], img: 'travel_bag_3650', de: [8, 11, 16, 25, 29, 41, 46, 50, 54, 3, 51, 57] },
    { k: 'quyetdinh', t: 'Một lần phải quyết định chuyện lớn', q: ['Lúc đó phải chọn giữa gì với gì?', 'Ai phản đối, ai ủng hộ?', 'Bây giờ nhìn lại thấy sao?'], img: 'wakaremichi_woman_5004', de: [4, 19, 33, 34, 36, 43, 48, 52, 60] },
    { k: 'banthan', t: 'Một đứa bạn thân lâu năm', q: ['Quen nhau từ đâu?', 'Hai đứa hay làm gì?', 'Có lần nào giận nhau hay giúp nhau?'], img: 'friends_man_1377', de: [10, 12, 13, 28, 30, 35, 38, 66, 17, 40] },
    { k: 'suco', t: 'Một lần gặp sự cố mà vẫn xoay được', q: ['Đang làm gì thì gặp chuyện?', 'Ai nghĩ ra cách gỡ?', 'Cuối cùng ra sao?'], img: 'kaden_kaichu_dentou_6755', de: [7, 14, 31, 47, 55, 61, 64, 9] },
    { k: 'choquen', t: 'Một chỗ bạn hay tới', q: ['Chỗ đó ở đâu, trông ra sao?', 'Tới đó để làm gì?', 'Điều thích và điều bực ở đó?'], img: 'cafe_window_1259', de: [1, 20, 22, 24, 45, 32] },
    { k: 'thoiquen', t: 'Một việc tối nào cũng làm', q: ['Làm việc đó từ khi nào?', 'Nó được gì, mất gì?', 'Có lần nào thấy hoặc xem được chuyện hay?'], img: 'sleep_nemurenai_man_0683', de: [2, 21, 62, 65, 59, 63] },
    { k: 'quangduong', t: 'Một quãng đường bạn đi hoài', q: ['Từ đâu tới đâu, đi bằng gì?', 'Lần nào nhớ nhất?', 'Gặp ai trên đường?'], img: 'bus_stand_4543', de: [15, 18, 58] }
  ]
};
/* hình bìa cho thẻ chuyện: AI chọn 1 khoá theo nội dung */
window.NV_KHO_BIA = {
  ba: ['taisyoku_hanataba_old_woman_8316', 'bà, người phụ nữ lớn tuổi'], ong: ['shinpai_ojiisan_5897', 'ông, người đàn ông lớn tuổi'], bantrai: ['friends_man_1377', 'nhóm bạn trai'], bangai: ['friends_girl_3146', 'bạn gái thân'],
  giadinh: ['family_happy_banzai_4527', 'gia đình, cha mẹ, anh em'], buacom: ['family_syokutaku_6947', 'bữa cơm, ăn uống'], cho: ['shopping_ichiba_yatai_9688', 'chợ, buôn bán'], vali: ['travel_bag_3650', 'chuyến đi, du lịch'],
  nui: ['mountain_yama_5448', 'núi, đồi, cắm trại'], bien: ['beach_suna_oshiro_0099', 'biển'], mua: ['fashion_raincoat_amagappa_2312', 'mưa, thời tiết xấu'], xebuyt: ['bus_stand_4543', 'xe buýt, xe khách'], xehoi: ['car_compact_5169', 'xe hơi, lái xe'],
  ketxe: ['car_jutai_7414', 'kẹt xe'], truong: ['school_class_8861', 'trường, lớp, thầy cô'], dauthi: ['juken_goukakuhappyou_happy_5919', 'thi cử, đậu'], congty: ['business_kyouryoku_2817', 'công việc, làm nhóm'], sankhau: ['speech_woman_1523', 'thuyết trình, sân khấu'],
  dienthoai: ['walking_smartphone_8451', 'điện thoại, mạng xã hội'], maytinh: ['computer_error_bluescreen_2350', 'máy tính, công nghệ hư'], caphe: ['cafe_window_1259', 'quán cà phê'], nhac: ['music_air_guitar_5096', 'âm nhạc, ban nhạc'],
  thethao: ['sports_soccer_boy_4645', 'thể thao, đá banh'], benhvien: ['hospital_taiin_1557', 'bệnh viện, sức khoẻ'], cho_meo: ['animal_dog_osuwari_5136', 'chó, thú cưng'], tien: ['chokin_woman_3559', 'tiền, tiết kiệm'], qua: ['present_box_3084', 'quà, sinh nhật'],
  tiec: ['surprise_party_woman_6210', 'tiệc, ăn mừng'], den: ['kaden_kaichu_dentou_6755', 'cúp điện, bóng tối'], sach: ['book_2458', 'sách, đọc'], cay: ['flower_hachiue_8681', 'trồng cây, vườn'], nauan: ['cooking_donabe_6836', 'nấu ăn'],
  nha: ['house_danmen_2kai_4548', 'nhà cửa, dọn nhà'], thanhpho: ['building_high2_2931', 'thành phố, toà nhà'], hocdem: ['study_night_girl_5647', 'học khuya, học ngoại ngữ'], anui: ['nagusame_friend_4138', 'an ủi, buồn, giận nhau'], lac: ['maigo_machi_woman_6544', 'lạc đường, nơi lạ'],
  daysom: ['mezamashidokei_2885', 'dậy sớm, thói quen'], giai: ['medal1', 'giải thưởng, thắng'], ngaro: ['wakaremichi_woman_5004', 'quyết định, ngã rẽ'], taphoa: ['omise_shop_tatemono_6831', 'cửa hàng, làm thêm'], chuphinh: ['job_cameraman_woman_7407', 'chụp ảnh, quay phim']
};
