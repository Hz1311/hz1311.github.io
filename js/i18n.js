/* i18n.js — Lớp dịch giao diện: Tiếng Việt -> song ngữ Anh + Trung.
 *
 * Cách hoạt động: sau khi giao diện được vẽ (và mỗi lần vẽ lại), script quét các
 * text node + thuộc tính (placeholder/title/aria-label) và thay các cụm tiếng Việt
 * có trong từ điển DICT bằng "English 中文". Không sửa dữ liệu bài học.
 *
 * Bật/tắt: đặt window.I18N_ENABLED = false trước khi tải file này để giữ tiếng Việt.
 * Thêm chuỗi mới: thêm một dòng [tiếng Việt, English, 中文] vào DICT.
 *   - Khóa bắt đầu bằng "=" chỉ khớp khi CẢ đoạn chữ đúng bằng khóa đó (dùng cho từ ngắn).
 *   - Các khóa còn lại khớp theo đoạn con, khóa dài được thử trước.
 */
(function () {
  'use strict';
  if (window.I18N_ENABLED === false) return;
  // Vietnamese learners (admin setting): keep the Vietnamese source text and only add the Chinese label ("Trang chủ 首页").
  const VI_MODE = window.I18N_LANG === 'VI';

  // [vi, en, zh]
  const DICT = [
    // ---------- Điều hướng / thanh trên ----------
    ['=Trang chủ', 'Home', '首页'],
    ['=Học', 'Learn', '学习'],
    ['=Luyện tập', 'Practice', '练习'],
    ['=Thi thử', 'Mock Exam', '模拟考试'],
    ['=Tiến độ', 'Progress', '进度'],
    ['=Từ vựng', 'Vocabulary', '词汇'],
    ['=Hán tự', 'Characters', '汉字'],
    ['=Bộ thủ', 'Radicals', '部首'],
    ['=Tập viết', 'Writing', '书写'],
    ['=Từ điển', 'Dictionary', '词典'],
    ['=Trò chơi', 'Game', '游戏'],
    ['=Lộ trình', 'Path', '学习路径'],
    // ---------- Level / textbook / unit names that come from the database ----------
    ['Nền Tảng & Ngữ Âm', 'Foundation & Pronunciation', '基础与语音'],
    ['Nhập Môn Ngữ Âm & Hán Tự', 'Pinyin & Chinese Character Fundamentals', '语音与汉字入门'],
    ['HSK 3.0 Giáo Trình Cấp 1', 'New HSK Course 1', '新HSK教程1'],
    ['HSK 3.0 Giáo Trình Cấp 2', 'New HSK Course 2', '新HSK教程2'],
    ['HSK 3.0 Giáo Trình Cấp 3', 'New HSK Course 3', '新HSK教程3'],
    ['HSK 3.0 - Cấp 1', 'HSK 1 一级', ''],
    ['HSK 3.0 - Cấp 2', 'HSK 2 二级', ''],
    ['HSK 3.0 - Cấp 3', 'HSK 3 三级', ''],
    [' (FOUNDATION)', '', ''],
    [' (HSK3_1)', '', ''],
    [' (HSK3_2)', '', ''],
    [' (HSK3_3)', '', ''],
    ['Key grammar 语法要点 bài học', 'Key grammar 语法要点', ''],
    ['Ẩn/hiện menu', 'Show / hide menu', '显示/隐藏菜单'],
    ['=Vào học →', 'Start →', '开始 →'],
    ['Vào học', 'Start', '开始'],
    ['=Cài đặt', 'Settings', '设置'],
    ['=Quản trị', 'Admin', '管理'],
    ['=Đăng nhập', 'Log in', '登录'],
    ['=Đăng xuất', 'Log out', '退出'],
    ['=Học viên', 'Learner', '学员'],
    ['=Ngữ âm', 'Phonetics', '语音'],
    ['Tìm từ vựng, Hán tự, ngữ pháp, bài học...', 'Search vocabulary, characters, grammar, lessons...', '搜索词汇、汉字、语法、课程…'],
    ['Tiếng Trung thế hệ mới cho người Việt', 'Next-gen Chinese for Vietnamese learners', '面向越南人的新一代中文'],
    ['HanziiNextGen — Tiếng Trung thế hệ mới cho người Việt', 'HanziiNextGen — Next-gen Chinese for Vietnamese learners', 'HanziiNextGen — 面向越南人的新一代中文'],
    ['Học từng bước', 'Step by step', '循序渐进'],
    ['Mở menu', 'Open menu', '打开菜单'],
    ['Thông báo mới', 'New notifications', '新通知'],
    ['Hồ sơ cá nhân', 'My profile', '个人资料'],
    ['Thành viên Pro', 'Pro member', '专业会员'],
    ['CẤP ĐỘ HIỆN TẠI', 'CURRENT LEVEL', '当前等级'],
    ['CHUỖI HỌC LIÊN TIẾP', 'LEARNING STREAK', '连续学习'],
    ['SỐ BÀI ĐÃ HOÀN THÀNH', 'LESSONS COMPLETED', '已完成课程'],
    ['ĐỘ CHÍNH XÁC LUYỆN TẬP', 'PRACTICE ACCURACY', '练习正确率'],
    ['Chuỗi ngày học', 'Day streak', '连续天数'],
    ['0 ngày', '0 days', '0 天'],
    ['XP để lên Lv. ', 'XP to reach Lv. ', '升级所需经验 Lv. '],
    ['XP — còn ', 'XP — remaining ', '经验值 — 还差 '],

    // ---------- Trang chủ / lộ trình ----------
    ['Xem toàn bộ lộ trình →', 'View full roadmap →', '查看完整路线 →'],
    ['Lộ trình học chuẩn quốc tế', 'International learning roadmap', '国际标准学习路线'],
    ['📖 Lộ trình học của bạn', '📖 Your learning roadmap', '📖 你的学习路线'],
    ['▶ Học bài mới: Bài ', '▶ Start new lesson: Lesson ', '▶ 学习新课：第'],
    ['▶ Bài học tiếp theo', '▶ Next lesson', '▶ 下一课'],
    ['Tiếp tục học', 'Continue learning', '继续学习'],
    ['Bắt đầu học', 'Start learning', '开始学习'],
    ['Vào học →', 'Start →', '开始学习 →'],
    ['↺ Học lại', '↺ Review again', '↺ 重学'],
    ['✓ Đã hoàn thành — đang học lại', '✓ Completed — reviewing', '✓ 已完成 — 复习中'],
    ['✓ Đã hoàn thành', '✓ Completed', '✓ 已完成'],
    ['🎉 Hoàn thành lộ trình', '🎉 Roadmap completed', '🎉 路线已完成'],
    ['🎉 Bạn đã học xong tất cả bài', '🎉 You have finished all lessons', '🎉 你已学完所有课程'],
    ['Chưa có bài học nào cho bộ giáo trình này.', 'No lessons yet for this course.', '该教材暂无课程。'],
    ['Đang tải giáo trình...', 'Loading curriculum...', '正在加载教材…'],
    ['Đang tải dữ liệu HanziiNextGen...', 'Loading HanziiNextGen data...', '正在加载 HanziiNextGen 数据…'],
    ['Đang tải...', 'Loading...', '加载中…'],
    ['🗓️ Kế hoạch hôm nay', "🗓️ Today's plan", '🗓️ 今日计划'],
    ['📊 Tiến độ tổng quan', '📊 Overall progress', '📊 总体进度'],
    ['📚 Tiến độ theo cấp độ', '📚 Progress by level', '📚 各级进度'],
    ['Mục tiêu: Giao tiếp', 'Goal: Communication', '目标：交际'],
    ['Chi tiết →', 'Details →', '详情 →'],
    ['Xem thêm →', 'See more →', '查看更多 →'],
    ['% lộ trình', '% of roadmap', '% 路线'],
    ['10 phút/ngày', '10 min/day', '每天 10 分钟'],
    ['Cố lên! Bạn đang tiến bộ rất tốt! 🚀', "Keep going! You're doing great! 🚀", '加油！你进步很快！🚀'],
    ['“Mỗi ngày một chút, bạn sẽ tiến bộ hơn bạn nghĩ!”', '"A little every day — you will improve more than you think!"', '“每天一点点，你会比想象中进步更多！”'],
    ['Tiến bộ mỗi ngày! 加油!', 'Improve every day! 加油!', '每天进步！加油！'],
    ['Tiến bộ hơn mỗi ngày! ✨', 'Better every day! ✨', '每天都在进步！✨'],
    ['Học từ mới mỗi ngày nhé! 📖', 'Learn new words every day! 📖', '每天学新词！📖'],
    ['Luyện tập mỗi ngày! 🎯', 'Practice every day! 🎯', '每天练习！🎯'],
    ['Cùng nói tiếng Trung nhé! 🗣️', "Let's speak Chinese! 🗣️", '一起说中文吧！🗣️'],
    ['Hiểu ngữ pháp, tự tin nói! 💬', 'Understand grammar, speak with confidence! 💬', '懂语法，自信开口！💬'],
    ['Chọn bài để bắt đầu! 🚀', 'Pick a lesson to begin! 🚀', '选一课开始吧！🚀'],
    ['Phát âm chuẩn, tự tin nói! 🎙️', 'Clear pronunciation, confident speaking! 🎙️', '发音标准，自信表达！🎙️'],
    ['Cài đặt theo cách của bạn! ⚙️', 'Set it up your way! ⚙️', '按你的方式设置！⚙️'],
    ['Bấm ô để nghe phát âm! 🎧', 'Tap a cell to hear it! 🎧', '点击格子听发音！🎧'],

    // ---------- Giáo trình / tab ----------
    ['📘 Giáo trình chuẩn', '📘 Standard course', '📘 标准教程'],
    ['📗 HSK 3.0 (mới)', '📗 HSK 3.0 (new)', '📗 HSK 3.0（新）'],
    ['← Quay lại lộ trình', '← Back to roadmap', '← 返回路线'],
    ['Về phần tương ứng trong lộ trình học', 'Back to the matching part of the roadmap', '返回路线中的对应部分'],
    ['← Quay lại Từ vựng', '← Back to Vocabulary', '← 返回词汇'],
    ['← Quay lại', '← Back', '← 返回'],
    ['Quay lại', 'Back', '返回'],
    ['Giáo trình', 'Course', '教材'],
    ['Bài học (Curriculum)', 'Lessons (Curriculum)', '课程（教材）'],

    // ---------- Trình học bài ----------
    ['1. Sách giáo khoa (', '1. Textbook (', '1. 教材（'],
    ['Sách giáo khoa', 'Textbook', '教材'],
    ['Sách bài tập', 'Workbook', '练习册'],
    ['2. Phần ghép âm', '2. Pinyin practice', '2. 拼音练习'],
    ['3. Mẫu câu lớp học', '3. Classroom phrases', '3. 课堂用语'],
    ['4. Chữ Hán (Chữ ', '4. Characters (Chars ', '4. 汉字（'],
    ['5. Bài tập', '5. Exercises', '5. 练习'],
    ['6. Luyện viết', '6. Writing practice', '6. 书写练习'],
    ['Bài học', 'Lesson', '课文'],
    ['Phần ghép âm', 'Pinyin practice', '拼音练习'],
    ['Workbook', 'Workbook', '练习册'],
    ['5. Luyện viết', '5. Writing practice', '5. 书写练习'],
    ['Mẫu câu lớp học', 'Classroom phrases', '课堂用语'],
    ['Mẫu câu thường dùng trong lớp', 'Common classroom phrases', '常用课堂用语'],
    ['3. Mẫu câu thường dùng trong lớp', '3. Common classroom phrases', '3. 常用课堂用语'],
    ['Chữ Hán', 'Characters', '汉字'],
    ['Bài tập', 'Exercises', '练习'],
    ['Luyện viết', 'Writing practice', '书写练习'],
    ['Tiến độ bài học', 'Lesson progress', '课程进度'],
    ['⏱️ Thời lượng:', '⏱️ Duration:', '⏱️ 时长：'],
    ['~ 25 phút', '~ 25 min', '约 25 分钟'],
    ['~10 phút', '~10 min', '约 10 分钟'],
    ['~5 phút', '~5 min', '约 5 分钟'],
    ['← Bước trước', '← Previous', '← 上一步'],
    ['Tiếp tục →', 'Continue →', '继续 →'],
    ['✅ Hoàn thành bài học', '✅ Complete lesson', '✅ 完成课程'],
    ['🎉 Đã ghi nhận hoàn thành bài học!', '🎉 Lesson completion recorded!', '🎉 已记录课程完成！'],
    ['🔁 Đã học lại xong bài này!', '🔁 You reviewed this lesson again!', '🔁 本课复习完成！'],
    ['Bạn đã học xong toàn bộ bài học!', 'You have finished all the lessons!', '你已学完全部课程！'],
    ['🎉 Chúc mừng bạn đã hoàn thành trọn vẹn 6 phần của bài học!', '🎉 Congratulations — you finished all 6 parts of the lesson!', '🎉 恭喜你完成了本课全部 6 个部分！'],
    ['Đang tải nội dung chi tiết bài học...', 'Loading lesson details...', '正在加载课程详情…'],
    ['Không tìm thấy bài học.', 'Lesson not found.', '未找到该课程。'],
    ['Lỗi tải bài học: ', 'Failed to load lesson: ', '课程加载失败：'],
    ['Hội thoại', 'Dialogue', '对话'],
    ['Hội thoại ', 'Dialogue ', '对话 '],
    ['Đoạn ', 'Part ', '第 '],
    ['Từ mới', 'New Words', '生词'],
    ['📖 Từ mới', '📖 New Words', '📖 生词'],
    ['Đoạn này không có từ mới.', 'No new words in this part.', '本段没有生词。'],
    ['Nghe cả đoạn hội thoại', 'Play whole dialogue', '播放整段对话'],
    ['Nghe câu này', 'Play this line', '播放这句'],
    ['Nghe từ này', 'Play this word', '播放这个词'],
    ['Minh họa hội thoại ', 'Dialogue illustration ', '对话插图 '],
    ['đoạn hội thoại · ', 'dialogues · ', '段对话 · '],
    ['Ví dụ minh họa cho từ vựng', 'Example sentences for the vocabulary', '词汇例句'],
    ['Ví dụ minh họa:', 'Example:', '例句：'],
    ['Ví dụ:', 'Example:', '例：'],
    ['📖 Ví dụ từ vựng thực tế', '📖 Real-life vocabulary examples', '📖 词汇实用例句'],
    ['💡 Ví dụ từ vựng:', '💡 Vocabulary example:', '💡 词汇例句：'],
    ['📐 Ngữ pháp trọng điểm bài học', '📐 Key grammar points', '📐 本课语法要点'],
    ['Ngữ pháp trọng điểm', 'Key grammar', '语法要点'],
    ['ℹ️ Bài học này không có điểm ngữ pháp mới', 'ℹ️ This lesson has no new grammar points', 'ℹ️ 本课没有新语法点'],
    ['Bài học này chưa có câu ví dụ minh họa riêng cho từ vựng.', 'This lesson has no example sentences for its vocabulary yet.', '本课暂无词汇例句。'],
    ['Xem kho từ vựng →', 'Open vocabulary bank →', '打开词汇库 →'],
    ['📋 Danh sách từ vựng (', '📋 Vocabulary list (', '📋 词汇表（'],
    ['📋 Danh sách từ', '📋 Word list', '📋 词表'],
    ['Bấm để nghe phát âm', 'Tap to hear pronunciation', '点击听发音'],
    ['Cách phát âm:', 'How to pronounce:', '发音方法：'],
    ['Quy tắc ngữ âm & Biến điệu chuẩn', 'Pronunciation & tone-change rules', '语音与变调规则'],
    ['Bảng cấu trúc âm tiết (trích sách)', 'Syllable structure table (from the book)', '音节结构表（节选自教材）'],
    ['Bảng biến điệu thanh 3 + thanh 3 (trích sách)', 'Third-tone + third-tone sandhi table (from the book)', '三声 + 三声 变调表（节选自教材）'],
    ['Bảng ghép âm Pinyin 2D', 'Pinyin 2D syllable chart', '拼音二维音节表'],
    ['🔤 Ma trận Thanh mẫu & Vận mẫu', '🔤 Initials & Finals matrix', '🔤 声母与韵母表'],
    ['Thanh mẫu', 'Initials', '声母'],
    ['Pinyin & Phát âm chuẩn', 'Pinyin & correct pronunciation', '拼音与标准发音'],
    ['Bảng Pinyin (2D Matrix)', 'Pinyin chart (2D matrix)', '拼音表（二维）'],
    ['🔤 Bảng Pinyin (2D Matrix)', '🔤 Pinyin chart (2D matrix)', '🔤 拼音表（二维）'],
    ['(Bảng Pinyin 2D)', '(Pinyin 2D chart)', '（拼音二维表）'],
    ['📑 Danh sách bài học Pinyin', '📑 Pinyin lesson list', '📑 拼音课程列表'],
    ['⭐ Pinyin yêu thích', '⭐ Favorite Pinyin', '⭐ 收藏的拼音'],
    ['Danh sách Pinyin đã đánh dấu', 'Bookmarked Pinyin', '已收藏的拼音'],
    ['Đang tải học liệu Pinyin...', 'Loading Pinyin materials...', '正在加载拼音资料…'],
    ['Lỗi tải Pinyin: ', 'Failed to load Pinyin: ', '拼音加载失败：'],
    ['Ô màu xanh là âm tiết hợp lệ', 'Blue cells are valid syllables', '蓝色格子为有效音节'],
    ['Bài tập trắc nghiệm Pinyin', 'Pinyin multiple-choice quiz', '拼音选择题'],
    ['🎧 Học Pinyin', '🎧 Learn Pinyin', '🎧 学拼音'],
    ['(Học Pinyin)', '(Learn Pinyin)', '（学拼音）'],

    // ---------- Phát âm / ghi âm / âm thanh ----------
    ['Tốc độ phát âm:', 'Playback speed:', '播放速度：'],
    ['Giọng phát âm:', 'Voice:', '发音人：'],
    ['Bình thường (1.0x)', 'Normal (1.0x)', '正常（1.0x）'],
    ['Nghe tốc độ chuẩn', 'Normal speed', '正常速度'],
    ['Nghe tốc độ chậm', 'Slow speed', '慢速'],
    ['Giọng chuẩn Bắc Kinh 🇨🇳', 'Standard Beijing voice 🇨🇳', '标准北京音 🇨🇳'],
    ['🔊 Nghe (giọng tổng hợp)', '🔊 Listen (synthesized voice)', '🔊 收听（合成语音）'],
    ['Nghe mẫu', 'Listen to sample', '听示范'],
    ['▶ Nghe mẫu', '▶ Listen to sample', '▶ 听示范'],
    ['Thu âm luyện phát âm', 'Record your pronunciation', '录音练习发音'],
    ['Ghi âm và tự đánh giá', 'Record and self-assess', '录音并自我评估'],
    ['🎙️ Ghi âm & so sánh', '🎙️ Record & compare', '🎙️ 录音并对比'],
    ['🎙️ Luyện phát âm', '🎙️ Pronunciation practice', '🎙️ 发音练习'],
    ['🎙️ Đang ghi âm... nói câu mẫu đi nào!', '🎙️ Recording... say the sample sentence!', '🎙️ 正在录音… 请读示范句！'],
    ['✓ Đã ghi âm xong! Hãy nghe lại và tự đánh giá nhé.', '✓ Recording finished! Listen back and rate yourself.', '✓ 录音完成！请回放并自我评价。'],
    ['Đang phát lại giọng của bạn...', 'Playing back your voice...', '正在回放你的录音…'],
    ['Đang nghe giọng của bạn...', 'Listening to your voice...', '正在聆听你的声音…'],
    ['🎧 Nghe giọng bạn', '🎧 Hear your voice', '🎧 听你的录音'],
    ['Bấm mic để bắt đầu nói', 'Tap the mic to start speaking', '点击麦克风开始说话'],
    ['Nhấn để nói', 'Press to speak', '按下说话'],
    ['Phát âm đạt 95/100', 'Pronunciation score 95/100', '发音得分 95/100'],
    ['Phát âm chuẩn', 'Accurate pronunciation', '发音标准'],
    ['Luyện phát âm câu', 'Sentence pronunciation', '句子发音练习'],
    ['Luyện nói', 'Speaking', '口语'],
    ['Luyện đọc', 'Reading aloud', '朗读'],
    ['Luyện nghe', 'Listening', '听力'],
    ['🎧 Luyện nghe', '🎧 Listening', '🎧 听力'],
    ['Nghe và hiểu', 'Listen and understand', '听并理解'],
    ['Nghe và chọn nghĩa đúng', 'Listen and choose the correct meaning', '听音选择正确意思'],
    ['🔈 Nghe và đoán', '🔈 Listen and guess', '🔈 听音猜词'],
    ['🎧 Luyện nghe - chọn đúng âm', '🎧 Listening — choose the right sound', '🎧 听力 — 选择正确读音'],
    ['🎧 Luyện nghe 5 câu', '🎧 Listening — 5 questions', '🎧 听力 — 5 题'],
    ['Trình duyệt không hỗ trợ phát âm', 'This browser does not support speech playback', '此浏览器不支持语音播放'],
    ['⚠️ Không phát được âm thanh — thử lại sau', '⚠️ Audio could not be played — try again later', '⚠️ 无法播放音频 — 请稍后再试'],
    ['Chưa có file ghi âm workbook cho track ', 'No workbook recording for track ', '暂无练习册录音，音轨 '],
    ['Tự động phát âm khi lật từ:', 'Auto-play pronunciation when flipping a card:', '翻卡时自动播放发音：'],

    // ---------- Luyện tập (practice) ----------
    ['Luyện tập tổng hợp', 'Mixed practice', '综合练习'],
    ['Luyện tập trắc nghiệm', 'Multiple-choice practice', '选择题练习'],
    ['🔁 Luyện tập trắc nghiệm', '🔁 Multiple-choice practice', '🔁 选择题练习'],
    ['Luyện Hội thoại ngữ cảnh', 'Contextual dialogue practice', '情景对话练习'],
    ['🧩 Các dạng bài luyện tập khác', '🧩 Other practice types', '🧩 其他练习类型'],
    ['Hãy thử một dạng bài luyện tập khác ở trên.', 'Try another practice type above.', '请尝试上面的其他练习类型。'],
    ['Đang tải bài luyện tập...', 'Loading practice...', '正在加载练习…'],
    ['Đang chuẩn bị bài tập tương tác cho bài học này...', 'Preparing interactive exercises for this lesson...', '正在为本课准备互动练习…'],
    ['Chưa có dữ liệu cho dạng bài này', 'No data for this exercise type yet', '该题型暂无数据'],
    ['📊 Tiến độ luyện tập hôm nay', "📊 Today's practice progress", '📊 今日练习进度'],
    ['🕘 Lịch sử luyện tập gần đây', '🕘 Recent practice history', '🕘 最近练习记录'],
    ['Thử thách Nối Hán tự với nghĩa 🧩', 'Match characters to meanings 🧩', '汉字配对挑战 🧩'],
    ['Thử thách Nhận diện chữ Hán 🎮', 'Character recognition challenge 🎮', '汉字识别挑战 🎮'],
    ['Thử thách Luyện viết nét chữ ✏️', 'Stroke-writing challenge ✏️', '笔画书写挑战 ✏️'],
    ['Thử thách Hán tự', 'Character challenge', '汉字挑战'],
    ['Nối Hán tự với nghĩa', 'Match characters to meanings', '汉字配对'],
    ['Ghép nghĩa', 'Match meanings', '配对词义'],
    ['Nhận diện', 'Recognition', '识别'],
    ['Chọn Hán tự đúng', 'Choose the correct character', '选择正确的汉字'],
    ['Chọn nghĩa đúng của từ', 'Choose the correct meaning of the word', '选择该词的正确意思'],
    ['Chọn nghĩa đúng của Hán tự này', 'Choose the correct meaning of this character', '选择这个汉字的正确意思'],
    ['Chọn nghĩa đúng', 'Choose the correct meaning', '选择正确的意思'],
    ['Đọc và chọn đáp án đúng', 'Read and choose the correct answer', '阅读并选择正确答案'],
    ['Nghe và chọn nghĩa đúng', 'Listen and choose the correct meaning', '听音选择正确意思'],
    ['Chọn A-E', 'Choose A–E', '选择 A–E'],
    ['Tranh cần ghép với hội thoại:', 'Pictures to match with the dialogues:', '需要与对话配对的图片：'],
    ['Các đoạn hội thoại cần ghép:', 'Dialogues to match:', '需要配对的对话：'],
    ['Dựa vào ngữ cảnh của câu để chọn đáp án đúng.', 'Use the context of the sentence to choose the right answer.', '根据句子语境选择正确答案。'],
    ['Chọn cách giải thích đúng của cấu trúc ngữ pháp', 'Choose the correct explanation of the grammar structure', '选择该语法结构的正确解释'],
    ['Kiểm tra đáp án', 'Check answer', '检查答案'],
    ['✅ Kiểm tra đáp án', '✅ Check answer', '✅ 检查答案'],
    ['✓ Kiểm tra', '✓ Check', '✓ 检查'],
    ['Nhập đáp án', 'Enter answer', '输入答案'],
    ['Nhập pinyin', 'Enter pinyin', '输入拼音'],
    ['✓ Chính xác! Âm bạn nghe là', '✓ Correct! The sound you heard is', '✓ 正确！你听到的是'],
    ['✓ Chính xác! ', '✓ Correct! ', '✓ 正确！'],
    ['✗ Chưa đúng. ', '✗ Not quite. ', '✗ 不对。'],
    ['✗ Chưa đúng rồi, hãy nghe lại nhé!', '✗ Not correct — listen again!', '✗ 不对，再听一遍吧！'],
    ['✗ Sai — thử lại', '✗ Wrong — try again', '✗ 错误 — 再试一次'],
    ['✗ Đáp án: ', '✗ Answer: ', '✗ 答案：'],
    ['✓ Đúng', '✓ Correct', '✓ 正确'],
    ['✅ Đúng! Còn ', '✅ Correct! Remaining ', '✅ 正确！还剩 '],
    ['Chính xác!', 'Correct!', '正确！'],
    ['Chưa đúng!', 'Not quite!', '不对！'],
    ['Hãy thử lại với đáp án khác nhé.', 'Try again with a different answer.', '请换一个答案再试。'],
    ['Bạn đã chọn đáp án hoàn toàn đúng.', 'You picked the fully correct answer.', '你选对了答案。'],
    ['Trả lời đúng:', 'Correct answers:', '答对：'],
    ['Trả lời sai:', 'Wrong answers:', '答错：'],
    ['Câu đã làm:', 'Questions done:', '已做题数：'],
    ['câu đúng', 'correct', '题正确'],
    ['Kết quả: ', 'Result: ', '结果：'],
    ['Kết quả tra cứu:', 'Search results:', '查询结果：'],
    ['🎉 Hoàn thành với ', '🎉 Completed with ', '🎉 完成，得分 '],
    ['🔖 Đã lưu câu hỏi', '🔖 Question saved', '🔖 已收藏题目'],
    ['Đã bỏ lưu câu hỏi', 'Question unsaved', '已取消收藏题目'],
    ['Đánh dấu câu hỏi', 'Bookmark question', '收藏题目'],
    ['Cùng bộ thủ', 'Same radical', '同部首'],
    ['↺ Làm lại', '↺ Try again', '↺ 重做'],
    ['Làm bài ngay →', 'Start now →', '立即练习 →'],
    ['⭐ Từ yêu thích', '⭐ Favorite words', '⭐ 收藏词'],
    ['💾 Từ đã học', '💾 Learned words', '💾 已学词汇'],
    ['🗂️ Bộ sưu tập', '🗂️ Collection', '🗂️ 收藏集'],
    ['từ đã học', 'words learned', '已学词汇'],
    ['Từ vựng của tôi', 'My vocabulary', '我的词汇'],
    ['Củng cố kiến thức', 'Reinforce knowledge', '巩固知识'],

    // ---------- Từ vựng / Hán tự / Bộ thủ ----------
    ['Từ vựng tiếng Trung', 'Chinese vocabulary', '中文词汇'],
    ['Đang tải kho từ vựng...', 'Loading vocabulary bank...', '正在加载词汇库…'],
    ['Lỗi tải từ vựng: ', 'Failed to load vocabulary: ', '词汇加载失败：'],
    ['Kho 658+ từ vựng chuẩn HSK với âm Hán-Việt, phát âm và nghĩa đầy đủ.', '658+ HSK vocabulary entries with pronunciation and full meanings.', '658+ 个 HSK 词汇，含发音与完整释义。'],
    ['📑 Học từ vựng', '📑 Study vocabulary', '📑 学习词汇'],
    ['Hán tự & Luyện viết', 'Characters & Writing', '汉字与书写'],
    ['Hán tự', 'Characters', '汉字'],
    ['Hán tự &', 'Characters &', '汉字 &'],
    ['🈷️ Hán tự (', '🈷️ Characters (', '🈷️ 汉字（'],
    ['🏮 Học Hán tự', '🏮 Learn characters', '🏮 学汉字'],
    ['📋 Danh sách Hán tự', '📋 Character list', '📋 汉字列表'],
    ['Đang tải dữ liệu Hán tự...', 'Loading character data...', '正在加载汉字数据…'],
    ['Đang tải danh sách chữ Hán...', 'Loading character list...', '正在加载汉字列表…'],
    ['Hán tự trọng tâm trong bài học', 'Key characters in this lesson', '本课重点汉字'],
    ['Chữ Hán: ', 'Character: ', '汉字：'],
    ['Chữ Hán thuộc bộ ', 'Characters with radical ', '属于部首的汉字 '],
    ['🔸 Số từ vựng liên quan trong chương trình:', '🔸 Related vocabulary in the course:', '🔸 教程中的相关词汇：'],
    ['🔸 Mức độ phổ biến:', '🔸 Frequency:', '🔸 常用程度：'],
    ['Từ vựng liên quan', 'Related vocabulary', '相关词汇'],
    ['Thông tin từ điển', 'Dictionary info', '词典信息'],
    ['Chiết tự:', 'Decomposition:', '拆字：'],
    ['Chưa có dữ liệu chiết tự cho chữ này.', 'No decomposition data for this character yet.', '该字暂无拆字数据。'],
    ['Chưa có dữ liệu chiết tự cho chữ', 'No decomposition data for character', '暂无拆字数据：'],
    ['Chưa có dữ liệu chiết tự.', 'No decomposition data yet.', '暂无拆字数据。'],
    ['Chưa có từ vựng nào trong chương trình học dùng chữ này.', 'No course vocabulary uses this character yet.', '教程中暂无使用该字的词汇。'],
    ['Chưa có chữ Hán nào trong chương trình học thuộc bộ thủ này.', 'No course characters use this radical yet.', '教程中暂无属于该部首的汉字。'],
    ['Chưa có câu ví dụ nào trong chương trình học cho chữ này.', 'No example sentences for this character in the course yet.', '教程中暂无该字的例句。'],
    ['Chưa xác định bộ thủ cho chữ này.', 'Radical not identified for this character.', '尚未确定该字的部首。'],
    ['Chưa xác định bộ thủ', 'Radical not identified', '尚未确定部首'],
    ['Chưa xác định', 'Not identified', '未确定'],
    ['Chưa có trong từ điển 616 chữ', 'Not in the 616-character dictionary', '不在 616 字词典中'],
    ['Không tìm thấy chữ', 'Character not found', '未找到汉字'],
    ['Không tìm thấy bộ thủ #', 'Radical not found #', '未找到部首 #'],
    ['Không có kết quả.', 'No results.', '没有结果。'],
    ['Xem tất cả kết quả cho', 'See all results for', '查看全部结果：'],
    ['🔍 Tra cứu', '🔍 Look up', '🔍 查询'],
    ['TRA CỨU', 'LOOK UP', '查询'],
    ['Đang tra cứu', 'Searching', '正在查询'],
    ['Lỗi tra cứu: ', 'Lookup error: ', '查询出错：'],
    ['Duyệt theo Bộ thủ', 'Browse by radical', '按部首浏览'],
    ['Xem tất cả bộ thủ →', 'See all radicals →', '查看全部部首 →'],
    ['214 Bộ thủ Khang Hy', '214 Kangxi radicals', '康熙 214 部首'],
    ['Đang tải 214 bộ thủ...', 'Loading 214 radicals...', '正在加载 214 个部首…'],
    ['Lỗi tải danh sách bộ thủ: ', 'Failed to load radicals: ', '部首列表加载失败：'],
    ['Lỗi tải chữ Hán theo bộ thủ: ', 'Failed to load characters by radical: ', '按部首加载汉字失败：'],
    ['🀄 Bộ thủ', '🀄 Radicals', '🀄 部首'],
    ['BỘ THỦ', 'RADICALS', '部首'],
    ['HÁN TỰ', 'CHARACTERS', '汉字'],
    ['Bộ thủ:', 'Radical:', '部首：'],
    ['Số nét:', 'Strokes:', '笔画数：'],
    ['Có nét', 'Strokes', '笔画'],
    ['Loại:', 'Type:', '类型：'],
    ['Ý nghĩa', 'Meaning', '意思'],
    ['Cùng kiểu vị trí bộ thủ với ', 'Same radical position as ', '部首位置相同：'],
    ['Vị trí của bộ thủ trong kết cấu chữ Hán', 'Radical position within the character', '部首在汉字中的位置'],
    ['Đã sao chép chữ Hán: ', 'Character copied: ', '已复制汉字：'],
    ['Sao chép chữ Hán', 'Copy character', '复制汉字'],
    ['Giản thể (简体)', 'Simplified (简体)', '简体'],
    ['Chế độ chữ Hán:', 'Character mode:', '汉字模式：'],
    ['Chỉ Hán tự (Pure Hanzi)', 'Hanzi only', '仅汉字'],

    // ---------- Luyện viết ----------
    ['Luyện viết thứ tự nét Hán tự', 'Chinese stroke-order practice', '汉字笔顺练习'],
    ['Luyện viết nét', 'Stroke practice', '笔画练习'],
    ['Luyện viết Hán tự', 'Character writing', '汉字书写'],
    ['Phiếu tập viết chữ Hán', 'Character writing worksheet', '汉字练字纸'],
    ['Phiếu tập viết — ', 'Writing worksheet — ', '练字纸 — '],
    ['🖨️ In phiếu tập viết (A4)', '🖨️ Print writing worksheet (A4)', '🖨️ 打印练字纸 (A4)'],
    ['🖨️ In trang tập viết (A4, ', '🖨️ Print writing page (A4, ', '🖨️ 打印练字页 (A4，'],
    ['🖨️ In phiếu tập viết', '🖨️ Print writing worksheet', '🖨️ 打印练字纸'],
    ['In phiếu tập viết (', 'Print writing worksheet (', '打印练字纸（'],
    ['🖨️ In phiếu này', '🖨️ Print this sheet', '🖨️ 打印此页'],
    ['🖨️ In cả danh sách (', '🖨️ Print whole list (', '🖨️ 打印整个列表（'],
    ['🖨️ In chữ này', '🖨️ Print this character', '🖨️ 打印此字'],
    ['🖨️ Tạo & In', '🖨️ Create & Print', '🖨️ 生成并打印'],
    ['In phiếu tập viết theo phần:', 'Print worksheet by part:', '按部分打印练字纸：'],
    ['Số dòng mỗi chữ (15 ô/dòng)', 'Rows per character (15 cells/row)', '每字行数（每行 15 格）'],
    ['Kiểu ô viết', 'Grid style', '格子样式'],
    ['Phần I – Nét chữ Hán', 'Part I – Basic strokes', '第一部分 – 基本笔画'],
    ['Phần I: Nét chữ Hán', 'Part I: Basic strokes', '第一部分：基本笔画'],
    ['Phần II – Thứ tự các nét', 'Part II – Stroke order', '第二部分 – 笔顺'],
    ['Phần II: Thứ tự các nét', 'Part II: Stroke order', '第二部分：笔顺'],
    ['Phần III – Bộ thủ', 'Part III – Radicals', '第三部分 – 部首'],
    ['Phần III: Bộ thủ', 'Part III: Radicals', '第三部分：部首'],
    ['Các chữ cần luyện viết trong bài này:', 'Characters to practice writing in this lesson:', '本课需要练习书写的汉字：'],
    ['Thứ tự nét: ', 'Stroke order: ', '笔顺：'],
    ['Thứ tự nét (', 'Stroke order (', '笔顺（'],
    ['Đang tải thứ tự nét...', 'Loading stroke order...', '正在加载笔顺…'],
    ['Đang tải dữ liệu nét...', 'Loading stroke data...', '正在加载笔画数据…'],
    ['Đang mô phỏng thứ tự nét...', 'Animating stroke order...', '正在演示笔顺…'],
    ['Xem mô phỏng nét vẽ', 'Watch stroke animation', '观看笔画演示'],
    ['Bấm ▶ Mô phỏng để xem, hoặc Tự viết để luyện.', 'Press ▶ Animate to watch, or Write to practice.', '点击 ▶ 演示观看，或点击“自己写”练习。'],
    ['▶ Mô phỏng nét vẽ', '▶ Animate strokes', '▶ 演示笔画'],
    ['▶ Mô phỏng', '▶ Animate', '▶ 演示'],
    ['▶ Phát mô phỏng nét vẽ', '▶ Play stroke animation', '▶ 播放笔画演示'],
    ['▶ Xem video nét vẽ', '▶ Watch stroke video', '▶ 观看笔画视频'],
    ['✏️ Xem nét bút', '✏️ View strokes', '✏️ 查看笔画'],
    ['Phát lại bút thuận', 'Replay stroke order', '重播笔顺'],
    ['✍️ Tự viết (có gợi ý)', '✍️ Write (with hints)', '✍️ 自己写（有提示）'],
    ['🎯 Không gợi ý', '🎯 No hints', '🎯 无提示'],
    ['✍️ Viết tay', '✍️ Handwriting', '✍️ 手写'],
    ['✏️ Tự luyện viết trên ô', '✏️ Practice writing on the grid', '✏️ 在格子上自己练写'],
    ['Viết theo', 'Trace', '描红'],
    ['🗑️ Xóa nét', '🗑️ Clear strokes', '🗑️ 清除笔画'],
    ['Đã xóa bảng viết', 'Writing board cleared', '已清除书写板'],
    ['Hãy vẽ nét đầu tiên...', 'Draw the first stroke...', '请画第一笔…'],
    ['Xong! Bấm Tự viết để thử.', 'Done! Press Write to try.', '完成！点击“自己写”试试。'],
    ['🎉 Hoàn hảo! Không sai nét nào.', '🎉 Perfect! No wrong strokes.', '🎉 完美！没有错笔。'],
    ['❌ Sai nét thứ ', '❌ Wrong stroke #', '❌ 第几笔错误：'],
    ['Nét bút:', 'Strokes:', '笔画：'],
    ['Chuẩn nét bút StrokeOrder.com & Chiết tự phân tích Pleco: ', 'Stroke order from StrokeOrder.com & Pleco decomposition: ', '笔顺来自 StrokeOrder.com，拆字来自 Pleco：'],
    ['⚠️ Chưa có dữ liệu nét cho chữ này (cần Internet).', '⚠️ No stroke data for this character (Internet required).', '⚠️ 该字暂无笔画数据（需要联网）。'],
    ['Không tải được thư viện Hanzi Writer (cần kết nối Internet).', 'Could not load the Hanzi Writer library (Internet required).', '无法加载 Hanzi Writer 库（需要联网）。'],
    ['Đang phát video mô phỏng thứ tự nét cho chữ: ', 'Playing stroke-order video for: ', '正在播放笔顺视频：'],
    ['▶ Đang phát mô phỏng nét vẽ chữ ', '▶ Playing stroke animation for ', '▶ 正在播放笔画演示：'],
    ['🌐 Video mô phỏng nét vẽ — StrokeOrder.com', '🌐 Stroke animation video — StrokeOrder.com', '🌐 笔画演示视频 — StrokeOrder.com'],
    ['Video mô phỏng nét vẽ chữ ', 'Stroke animation video for ', '笔画演示视频：'],
    ['Video mô phỏng nét vẽ: ', 'Stroke animation video: ', '笔画演示视频：'],
    ['Nguồn: strokeorder.com', 'Source: strokeorder.com', '来源：strokeorder.com'],
    ['Nguồn ngoài: strokeorder.com', 'External source: strokeorder.com', '外部来源：strokeorder.com'],
    ['Ô trống — không có đường canh', 'Blank cell — no guidelines', '空白格 — 无参考线'],
    ['田字格 (Tian Zi Ge) — ô chữ thập, chuẩn luyện viết cơ bản', '田字格 (Tian Zi Ge) — cross grid, standard for basic practice', '田字格 — 十字格，基础练字标准'],
    ['米字格 (Mi Zi Ge) — ô chữ thập + chéo, canh nét chi tiết hơn', '米字格 (Mi Zi Ge) — cross + diagonals, finer stroke alignment', '米字格 — 十字加对角线，笔画定位更细'],
    ['回宫格 (Hui Gong Ge) — khung lồng trong, canh khoảng cách', '回宫格 (Hui Gong Ge) — nested frame, for spacing', '回宫格 — 内外框，便于控制间距'],
    ['nét ngang gãy', 'horizontal-turn stroke', '横折'],
    ['nét ngang móc', 'horizontal-hook stroke', '横钩'],
    ['nét sổ gãy', 'vertical-turn stroke', '竖折'],
    ['nét sổ móc', 'vertical-hook stroke', '竖钩'],
    ['nét ngang', 'horizontal stroke', '横'],
    ['nét chấm', 'dot stroke', '点'],
    ['nét cong', 'curved stroke', '弯'],
    ['nét phẩy', 'left-falling stroke', '撇'],
    ['nét gãy', 'turning stroke', '折'],
    ['nét hất', 'rising stroke', '提'],
    ['nét mác', 'right-falling stroke', '捺'],
    ['nét móc', 'hook stroke', '钩'],
    ['nét sổ', 'vertical stroke', '竖'],

    // ---------- Cài đặt / chế độ ----------
    ['🎯 Chế độ học tập (Dual Learning Mode)', '🎯 Learning mode (Dual Learning Mode)', '🎯 学习模式（双模式）'],
    ['⚙️ Tùy chọn học tập', '⚙️ Learning options', '⚙️ 学习选项'],
    ['Chọn phương pháp hiển thị từ vựng và câu phù hợp với bạn:', 'Choose how vocabulary and sentences are displayed:', '选择词汇和句子的显示方式：'],
    ['Chuyển đổi chế độ học', 'Switch learning mode', '切换学习模式'],
    ['Bấm để đổi chế độ học', 'Click to change learning mode', '点击切换学习模式'],
    ['Đã chuyển sang chế độ: ', 'Switched to mode: ', '已切换到模式：'],
    ['Hiển thị:', 'Display:', '显示：'],
    ['Hiển thị', 'Display', '显示'],
    ['Đang bật ✓', 'On ✓', '已开启 ✓'],
    ['Ngôn ngữ', 'Language', '语言'],
    ['Sẵn sàng HSK 4-6', 'HSK 4–6 ready', '已为 HSK 4–6 做好准备'],
    ['Khả năng mở rộng:', 'Extensibility:', '可扩展性：'],
    ['Đang phát triển', 'Under development', '开发中'],

    // ---------- Đăng nhập / quản trị / lỗi ----------
    ['Đăng nhập — HanziiNextGen', 'Log in — HanziiNextGen', '登录 — HanziiNextGen'],
    ['Đăng nhập học viên', 'Learner login', '学员登录'],
    ['Đăng nhập để tiếp tục học tiếng Trung', 'Log in to continue learning Chinese', '登录后继续学习中文'],
    ['Đăng nhập Admin', 'Admin login', '管理员登录'],
    ['Đang đăng nhập...', 'Logging in...', '正在登录…'],
    ['Tên đăng nhập', 'Username', '用户名'],
    ['Mật khẩu', 'Password', '密码'],
    ['Nhập tên đăng nhập admin', 'Enter admin username', '输入管理员用户名'],
    ['Nhập tên đăng nhập', 'Enter username', '输入用户名'],
    ['Nhập mật khẩu', 'Enter password', '输入密码'],
    ['Hiện/ẩn mật khẩu', 'Show/hide password', '显示/隐藏密码'],
    ['Vui lòng nhập tên đăng nhập và mật khẩu.', 'Please enter your username and password.', '请输入用户名和密码。'],
    ['Sai tên đăng nhập hoặc mật khẩu', 'Incorrect username or password', '用户名或密码错误'],
    ['Không thể kết nối máy chủ. Vui lòng thử lại.', 'Cannot reach the server. Please try again.', '无法连接服务器，请重试。'],
    ['Quản trị — HanziiNextGen', 'Admin — HanziiNextGen', '管理 — HanziiNextGen'],
    ['Trung tâm Quản trị & Truy xuất Nguồn gốc', 'Admin & Source Traceability Center', '管理与溯源中心'],
    ['🔐 Khu vực quản trị', '🔐 Admin area', '🔐 管理区'],
    ['Bảng điều khiển Admin', 'Admin dashboard', '管理员控制台'],
    ['Đang tải trung tâm quản trị...', 'Loading admin center...', '正在加载管理中心…'],
    ['Lỗi tải dữ liệu quản trị: ', 'Failed to load admin data: ', '管理数据加载失败：'],
    ['Các công cụ quản trị nội dung đầy đủ sẽ được bổ sung sau.', 'Full content-management tools will be added later.', '完整的内容管理工具将于稍后提供。'],
    ['Thống kê hệ thống', 'System statistics', '系统统计'],
    ['📚 Danh mục Nguồn Giáo trình', '📚 Course source catalog', '📚 教材来源目录'],
    ['Nguồn nội dung chuẩn mực 🛡️', 'Verified content sources 🛡️', '权威内容来源 🛡️'],
    ['Người dùng', 'Users', '用户'],
    ['Số hội thoại', 'Number of dialogues', '对话数'],
    ['mục liên kết', 'linked items', '个关联项'],
    ['• Tác giả: ', '• Author: ', '• 作者：'],
    ['Ảnh giao diện', 'UI screenshots', '界面截图'],
    ['Nguyễn Văn A', 'Nguyen Van A', '阮文 A'],

    // ---------- Lỗi / trạng thái chung ----------
    ['⚠️ Không phát được âm thanh (cả máy chủ lẫn giọng đọc máy', '⚠️ Audio could not be played (server and machine voice', '⚠️ 无法播放音频（服务器和机器语音'],
    ['đều không khả dụng)', 'are both unavailable)', '均不可用）'],
    ['không phát được', 'could not be played', '无法播放'],
    ['lỗi) — thử lại.', 'error) — try again.', '错误）— 请重试。'],
    ['Bài ', 'Lesson ', '第'],
    ['từ mới', 'new words', '生词'],
    ['=Hán-Việt', 'Sino-Vietnamese', '汉越音'],
    ['Chưa có', 'None yet', '暂无'],
    // ---------- Pha 2: câu giải thích dài / nội dung bài (chỉ tiếng Anh) ----------
    ["(Trung-Hán-Việt) or", "(Chinese–Sino-Vietnamese) or", ''],
    ["Từ vựng: ", "Vocabulary: ", ''],
    ["Nhập từ khóa vào ô tìm kiếm phía trên để tra cứu từ vựng hoặc Hán tự.", "Type a keyword in the search box above to look up vocabulary or characters.", ''],
    ["Hán-Việt: ", "Sino-Vietnamese: ", ''],
    ["Hán Việt: ", "Sino-Vietnamese: ", ''],
    ["Hán-Việt:", "Sino-Vietnamese:", ''],
    ["từ vựng", "words", ''],
    ["🔤 Từ vựng (", "🔤 Vocabulary (", ''],
    ["Từ vựng (", "Vocabulary (", ''],
    ["Luyện tập (", "Practice (", ''],
    ["Trung – Anh (Đủ Hán tự - Pinyin - Nghĩa - Tiếng Anh)", "Chinese–English (characters – pinyin – meaning – English)", ''],
    ["là tổ hợp âm–thanh không có chữ Hán thực tế nên không có âm thanh chuẩn", "is a sound–tone combination with no real Chinese character, so there is no standard audio", ''],
    ["Trình duyệt chưa hỗ trợ phát âm tự động và máy chủ phát âm cũng không phản hồi", "Your browser does not support automatic speech and the pronunciation server is not responding", ''],
    ["Trung - Hán Việt (Ẩn Anh)", "Chinese – Sino-Vietnamese (English hidden)", ''],
    ["Trung - Anh (Đủ Hán-Việt-Anh)", "Chinese – English (full: Sino-Vietnamese + English)", ''],
    ["Cùng HanziiNextGen học tiếng Trung mỗi ngày, tiến gần hơn với mục tiêu tự tin giao tiếp của bạn.", "Learn Chinese with HanziiNextGen every day and get closer to speaking with confidence.", ''],
    ["câu)", "questions)", ''],
    ["Chủ điểm", "Topic", ''],
    ["Học từ Zero → Foundation → HSK 1 → HSK 2 → HSK 3 với phương pháp toàn diện.", "Learn from Zero → Foundation → HSK 1 → HSK 2 → HSK 3 with a complete method.", ''],
    ["🎉 Đã đánh dấu ", "🎉 Marked ", ''],
    ["từ vựng bài học là đã nắm vững!", "lesson words as mastered!", ''],
    ["CHƯA CÓ ÂM HÁN-VIỆT", "NO SINO-VIETNAMESE READING", ''],
    ["chữ)", "characters)", ''],
    ["(tổng ", "(total ", ''],
    ["lỗi.", "errors.", ''],
    ["Luyện tập phát âm chính xác các thanh mẫu, vận mẫu và thanh điệu của từ trọng tâm trong bài.", "Practise accurate pronunciation of the initials, finals and tones of the key words in this lesson.", ''],
    ["Biến điệu hai thanh 3 (三声变调: 3 + 3 ➔ 2 + 3)", "Two third tones in a row (三声变调: 3 + 3 ➔ 2 + 3)", ''],
    ["Khi hai âm tiết mang thanh 3 đi liền nhau (như", "When two syllables with the third tone come one after the other (like", ''],
    ["), âm tiết thứ nhất đọc thành thanh 2:", "), the first syllable is pronounced with the second tone:", ''],
    ["=và", "and", ''],
    ["Thanh nhẹ (Khinh thanh 轻声) & Biến điệu của", "Neutral tone (轻声) & tone change of", ''],
    ["• Trong từ", "• In the word", ''],
    ["(xièxie), âm tiết thứ hai đọc nhẹ và ngắn (thanh nhẹ).", "(xièxie), the second syllable is read light and short (neutral tone).", ''],
    ["• Từ", "• The word", ''],
    ["(bù - thanh 4) khi đứng trước âm tiết thanh 4 sẽ biến điệu thành", "(bù – tone 4), when it comes before a tone-4 syllable, changes to", ''],
    ["thanh 2 (bú)", "tone 2 (bú)", ''],
    ["Trọng âm từ ghép & Ngữ điệu câu hỏi nghi vấn", "Word stress in compounds & intonation of question words", ''],
    ["Trong đại từ nghi vấn", "In the interrogative pronoun", ''],
    ["(shénme), trọng âm rơi vào", "(shénme), the stress falls on", ''],
    ["=, âm", ", and the syllable", ''],
    ["đọc nhẹ hạ giọng tự nhiên.", "is read lightly, with a naturally falling voice.", ''],
    ["Phân biệt âm uốn lưỡi (zh, ch, sh, r) và âm mặt lưỡi (j, q, x)", "Distinguish retroflex sounds (zh, ch, sh, r) from palatal sounds (j, q, x)", ''],
    ["Chú ý uốn cong đầu lưỡi khi phát âm", "Curl the tip of the tongue back when pronouncing", ''],
    ["(老师) và giữ mặt lưỡi áp sát ngạc cứng khi phát âm", "(老师), and keep the blade of the tongue close to the hard palate when pronouncing", ''],
    ["Âm tiết ", "Syllable ", ''],
    ["Chữ ", "Character ", ''],
    ["Theo giáo trình gốc, bài học này chưa giới thiệu cấu trúc ngữ pháp mới nào — nội dung trọng tâm nằm ở các mục khác (từ vựng, ngữ âm, chữ Hán...) của bài.", "According to the original course book, this lesson introduces no new grammar structure — its focus is in the other sections (vocabulary, pronunciation, characters …).", ''],
    ["Bài học này không có hội thoại — nội dung trọng tâm nằm ở các mục khác của bài (xem Từ vựng / Ngữ âm / Chữ Hán bên dưới).", "This lesson has no dialogue — its focus is in the other sections (see Vocabulary / Pronunciation / Characters below).", ''],
    ["từ)", "words)", ''],
    ["Chưa có file ghi âm gốc cho đoạn này — dùng nút 🔊 bên dưới để nghe phát âm tổng hợp.", "There is no original recording for this part — use the 🔊 button below to hear synthesized pronunciation.", ''],
    ["Bài học này không có hội thoại — xem mục 5. Bài tập bên dưới để luyện nghe/điền đáp án theo Workbook (nếu có).", "This lesson has no dialogue — see section 5, Exercises, below for listening and fill-in practice from the Workbook (if available).", ''],
    ["Bài học này không có câu hội thoại/từ vựng riêng để luyện nói — dùng nút 🔊 ở các mục khác của bài (Ngữ âm, Chữ Hán...) để luyện phát âm.", "This lesson has no dialogue lines or words of its own for speaking practice — use the 🔊 buttons in the other sections (Pronunciation, Characters …) to practise pronunciation.", ''],
    ["✍️ Hoặc dùng ô luyện viết tương tác ở mục 4 để luyện từng chữ ngay trên màn hình.", "✍️ Or use the interactive writing grid in section 4 to practise each character right on screen.", ''],
    ["Bài học chưa có danh sách chữ cần luyện viết riêng — dùng ô luyện viết tương tác ở mục 4 để luyện các chữ Hán trọng tâm.", "This lesson has no dedicated list of characters to practise writing — use the interactive writing grid in section 4 to practise the key characters.", ''],
    ["Sách bài tập (Workbook) chưa có mục 听力 (Listening) riêng cho bài này.", "The Workbook has no separate 听力 (Listening) section for this lesson.", ''],
    ["hội thoại (", "dialogues (", ''],
    ["→ chưa xác định rõ từ answer key (xem ghi chú)", "→ not clearly identified from the answer key (see note)", ''],
    ["Sách bài tập (Workbook) chưa có mục 阅读 (Reading) riêng cho bài này.", "The Workbook has no separate 阅读 (Reading) section for this lesson.", ''],
    ["=bước", "step", ''],
    ["Sách bài tập (Workbook) chưa có mục 汉字 (Characters) riêng cho bài này.", "The Workbook has no separate 汉字 (Characters) section for this lesson.", ''],
    ["⚠️ Bài học này không có mẫu câu lớp học riêng (课堂用语 chỉ xuất hiện ở các bài hội thoại của giáo trình HSK).", "⚠️ This lesson has no classroom phrases of its own (课堂用语 only appears in the dialogue lessons of the HSK course).", ''],
    ["Hội thoại & Từ vựng", "Dialogue & Vocabulary", ''],
    ["=Ngữ pháp", "Grammar", ''],
    ["Ngữ pháp:", "Grammar:", ''],
    ["Phân tích thanh mẫu, vận mẫu, thanh điệu và quy tắc biến âm thực tế.", "Analyse initials, finals, tones and real sound-change rules.", ''],
    ["🔤 Bảng Thanh mẫu (Initials) & Vận mẫu (Finals) — trích sách", "🔤 Initials & Finals table — from the book", ''],
    ["🎵 汉语的声调 — 4 Thanh điệu cơ bản (trích sách)", "🎵 汉语的声调 — The 4 basic tones (from the book)", ''],
    ["📣 朗读下列音节 — Đọc và chú ý sự khác biệt thanh điệu (trích sách)", "📣 朗读下列音节 — Read aloud and notice the tone differences (from the book)", ''],
    ["汉语的音节 — Cấu trúc âm tiết", "汉语的音节 — Syllable structure", ''],
    ["看图片，朗读下列单音节词语 — Luyện đọc âm tiết đơn (trích sách):", "看图片，朗读下列单音节词语 — Read single syllables aloud (from the book):", ''],
    ["看图片，朗读下列双音节词语 — Luyện đọc âm tiết đôi (trích sách):", "看图片，朗读下列双音节词语 — Read two-syllable words aloud (from the book):", ''],
    ["两个三声音节的连读变调 — Quy tắc biến điệu (trích sách)", "两个三声音节的连读变调 — Tone-change rule (from the book)", ''],
    ["📗 Bài tập ngữ âm trích từ sách Bài tập (Workbook)", "📗 Pronunciation exercises from the Workbook", ''],
    ["课堂用语 — Các câu giao tiếp thường dùng giữa giáo viên và học viên trong lớp học (áp dụng chung cho mọi bài học, không riêng bài này).", "课堂用语 — Common phrases between teacher and learners in class (shared by all lessons, not only this one).", ''],
    ["Nguồn ngoài: strokeorder.com — chỉ để minh họa tham khảo, không phải nội dung do HanziiNextGen biên soạn.", "External source: strokeorder.com — for illustration only, not content produced by HanziiNextGen.", ''],
    ["🔗 Từ vựng dùng chữ ", "🔗 Words using the character ", ''],
    ["Chưa tìm thấy từ vựng nào khác dùng chữ này trong chương trình học.", "No other course vocabulary uses this character yet.", ''],
    ["Trước tiên, nghe lại các đoạn hội thoại gốc của bài:", "First, listen again to the original dialogues of the lesson:", ''],
    ["Bài tập nghe trích từ sách Bài tập (Workbook)", "Listening exercises from the Workbook", ''],
    ["Bài tập đọc hiểu trích từ sách Bài tập (Workbook).", "Reading exercises from the Workbook.", ''],
    ["Trang tập viết và bài tập viết chữ Hán — dùng kèm ô luyện viết tương tác và video StrokeOrder.com ở mục 4 cho mọi chữ chưa có trang tập viết riêng.", "Writing sheets and character-writing exercises — use them together with the interactive writing grid and the StrokeOrder.com video in section 4 for any character without its own writing sheet.", ''],
    ["📝 Trang tập viết (trích TẬP VIẾT - Giáo trình chuẩn HSK1)", "📝 Writing sheet (from TẬP VIẾT – Standard Course HSK 1)", ''],
    ["📗 Bài tập chữ Hán trích từ sách Bài tập (Workbook)", "📗 Character exercises from the Workbook", ''],
    ["chữ, A4)", "characters, A4)", ''],
    ["🏠 Học", "🏠 Learn", ''],
    ["Phụ âm (Thanh mẫu) b - p - m - f", "Consonants (Initials) b – p – m – f", ''],
    ["Môi khép lại, bật hơi nhẹ. Âm không rung, không bật thanh. Giống âm", "Lips closed, lightly aspirated. Voiceless — no vocal-cord vibration. Like the sound", ''],
    ["trong tiếng Việt nhưng nhẹ hơn.", "in Vietnamese, but lighter.", ''],
    ["=bố", "dad", ''],
    ["=số 8", "number 8", ''],
    ["=trắng", "white", ''],
    ["=cốc, ly", "cup, glass", ''],
    ["Bật hơi nhẹ", "Lightly aspirated", ''],
    ["Bật hơi mạnh hơn", "More strongly aspirated", ''],
    ["Phụ âm (Thanh mẫu) d - t - n - l", "Consonants (Initials) d – t – n – l", ''],
    ["Đầu lưỡi chạm ngạc răng trên, không bật hơi, tương đương âm", "Tongue tip touches the upper alveolar ridge, unaspirated, like the sound", ''],
    ["=tiếng Việt.", "Vietnamese.", ''],
    ["=trong", "in", ''],
    ["=to, lớn", "big, large", ''],
    ["=nhiều", "many", ''],
    ["=đúng", "correct", ''],
    ["Không bật hơi", "Unaspirated", ''],
    ["Bật hơi mạnh (th)", "Strongly aspirated (th)", ''],
    ["Phụ âm (Thanh mẫu) g - k - h", "Consonants (Initials) g – k – h", ''],
    ["Cuống lưỡi nâng cao chạm ngạc mềm, không bật hơi, giống âm", "Back of the tongue raised to touch the soft palate, unaspirated, like the sound", ''],
    ["=quốc gia", "country", ''],
    ["Bật hơi cuống họng", "Aspirated from the throat", ''],
    ["Vận mẫu đơn a - o - e - i - u - ü", "Simple finals a – o – e – i – u – ü", ''],
    ["Miệng mở rộng, lưỡi để tự nhiên, phát âm như âm", "Mouth wide open, tongue relaxed, pronounced like the sound", ''],
    ["trong tiếng Việt.", "in Vietnamese.", ''],
    ["a (thán từ)", "a (interjection)", ''],
    ["Âm ơ/ưa sâu họng", "Deep-throat vowel, like Vietnamese ơ/ưa", ''],
    ["Môi tròn gần ô", "Rounded lips, close to Vietnamese ô", ''],
    ["Chế độ luyện phát âm theo danh sách", "Pronunciation practice mode by list", ''],
    ["Học cách phát âm chuẩn, đọc đúng và nói tự nhiên như người bản xứ.", "Learn standard pronunciation, read correctly and speak naturally like a native speaker.", ''],
    ["Chủ đề:", "Topic:", ''],
    ["🔀 So sánh dễ nhầm", "🔀 Easily confused", ''],
    ["Ma trận kết hợp 23 Thanh mẫu & 36 Vận mẫu có âm thanh 4 thanh điệu chuẩn.", "Matrix of 23 initials × 36 finals with standard audio for the 4 tones.", ''],
    ["Âm tiết:", "Syllable:", ''],
    ["=Mẹ", "Mom", ''],
    ["✓ Đã ghi âm xong — nghe lại và tự đánh giá phát âm của bạn nhé, chưa có chấm điểm tự động.", "✓ Recording finished — listen back and judge your own pronunciation (no automatic scoring yet).", ''],
    ["=Đọc hiểu", "Reading comprehension", ''],
    ["=trường", "school", ''],
    ["=học", "to study", ''],
    ["=lớp", "class", ''],
    ["=giáo viên", "teacher", ''],
    ["=thầy", "teacher (male)", ''],
    ["=cô", "teacher (female); Ms.", ''],
    ["=gia đình", "family", ''],
    ["=ăn", "to eat", ''],
    ["=cơm", "rice, meal", ''],
    ["=đồ ăn", "food", ''],
    ["=thức ăn", "food", ''],
    ["=uống", "to drink", ''],
    ["=nước", "water", ''],
    ["=cà phê", "coffee", ''],
    ["=công việc", "work, job", ''],
    ["=làm việc", "to work", ''],
    ["=nghề", "profession", ''],
    ["=bạn", "you; friend", ''],
    ["=người", "person", ''],
    ["=chị", "older sister", ''],
    ["=mẹ", "mom", ''],
    ["=ông", "grandfather; Mr.", ''],
    ["=bà", "grandmother", ''],
    ["=dì", "aunt", ''],
    ["=đi", "to go", ''],
    ["=đường", "road", ''],
    ["=du lịch", "travel", ''],
    ["=thời gian", "time", ''],
    ["=giờ", "hour; o'clock", ''],
    ["=năm", "year", ''],
    ["=tiền", "money", ''],
    ["=đẹp", "beautiful", ''],
    ["=lớn", "big", ''],
    ["=nhỏ", "small", ''],
    ["=hạnh phúc", "happy", ''],
    ["=buồn", "sad", ''],
    ["=hỏi", "to ask", ''],
    ["=trả lời", "to answer", ''],
    ["=viết", "to write", ''],
    ["=chữ", "character", ''],
    ["=thể thao", "sports", ''],
    ["=chơi", "to play", ''],
    ["=bệnh", "illness", ''],
    ["=ốm", "sick", ''],
    ["=sức khỏe", "health", ''],
    ["=bác sĩ", "doctor", ''],
    ["=thời tiết", "weather", ''],
    ["=mưa", "rain", ''],
    ["=nắng", "sunny", ''],
    ["=động vật", "animals", ''],
    ["=con chó", "dog", ''],
    [") có nghĩa là", ") means", ''],
    ["Dạng bài luyện tập này cần dữ liệu/khả năng chưa sẵn có trong ứng dụng (ví dụ: nhận diện giọng nói hoặc bài hội thoại có chấm điểm thật). Chúng tôi sẽ bổ sung khi có nội dung chuẩn.", "This type of exercise needs data or features that are not yet available in the app (for example speech recognition or scored dialogue practice). We will add it when proper content is ready.", ''],
    ["(bài luyện tập)", "(practice exercises)", ''],
    ["Chưa có lịch sử luyện tập nào (bài ở dạng Đọc hiểu sẽ được lưu lại).", "No practice history yet (reading-comprehension exercises are saved).", ''],
    ["Củng cố kiến thức qua bài tập trắc nghiệm, nghe và nhận diện chữ Hán.", "Reinforce your knowledge with multiple-choice exercises, listening and character recognition.", ''],
    ["Thời gian:", "Time:", ''],
    ["trong từ điển ", "in the dictionary ", ''],
    ["chữ Hán hiện có.", "characters available.", ''],
    ["Khám phá và chinh phục Hán tự qua hình ảnh, nét vẽ và ví dụ thực tế — từ điển ", "Explore and master characters through images, strokes and real examples — a dictionary of ", ''],
    ["chữ Hán thật.", "real characters.", ''],
    ["chữ cùng bộ)", "characters with the same radical)", ''],
    ["Bộ:", "Radical:", ''],
    ["(cùng bộ thủ)", "(same radical)", ''],
    ["Pinyin phụ:", "Other pinyin:", ''],
    ["=Ví dụ", "Examples", ''],
    ["🔸 Bộ", "🔸 Radical", ''],
    ["chưa xác định", "not identified", ''],
    ["Đang mở: ", "Now open: ", ''],
    ["Chọn một bộ thủ để xem toàn bộ Hán tự thuộc bộ đó trong chương trình học.", "Choose a radical to see all the characters with that radical in the course.", ''],
    ["chữ Hán trong chương trình", "characters in the course", ''],
    ["· Biến thể: ", "· Variants: ", ''],
    [": Tô màu đỏ thể hiện hướng vẽ chuẩn", ": red marks the standard drawing direction", ''],
    ["⚠️ Trình duyệt chặn cửa sổ mới — vui lòng cho phép pop-up để in phiếu tập viết", "⚠️ The browser blocked the new window — please allow pop-ups to print the writing sheet", ''],
    ["Quy tắc:", "Rule:", ''],
    ["chữ — HanziiNextGen", "characters — HanziiNextGen", ''],
    ["Học ngữ pháp theo chủ đề, dễ hiểu, có công thức và nhiều câu ví dụ thực tế.", "Learn grammar by topic — easy to follow, with formulas and many real example sentences.", ''],
    ["1. Đại từ nhân xưng (我, 你, 他/她, 我们, 你们, 他们)", "1. Personal pronouns (我, 你, 他/她, 我们, 你们, 他们)", ''],
    ["Dùng để chỉ người trong giao tiếp. Thêm 们 (men) để tạo thành số nhiều.", "Used to refer to people in conversation. Add 们 (men) to make the plural.", ''],
    ["💡 Cấu trúc & Lưu ý:", "💡 Structure & Notes:", ''],
    ["• Đại từ nhân xưng thường đứng trước động từ làm chủ ngữ.", "• Personal pronouns usually come before the verb as the subject.", ''],
    ["• Không có biến đổi hình thái theo ngôi như tiếng Anh.", "• The verb does not change its form with the person (no conjugation, unlike English “am / is / are”).", ''],
    ["• Trong văn nói, có thể dùng cách xưng hô thân mật hoặc lịch sự (您 nín).", "• In speech you can use a familiar or a polite form of address (您 nín).", ''],
    ["Tôi là học sinh.", "I am a student.", ''],
    ["Cô ấy là mẹ của tôi.", "She is my mother.", ''],
    ["Luyện hội thoại qua các tình huống thực tế, phản xạ tự nhiên như người bản xứ.", "Practise dialogues in real-life situations and react naturally like a native speaker.", ''],
    ["🛍️ Chủ đề: Đi mua sắm • Tại cửa hàng", "🛍️ Topic: Shopping • At the store", ''],
    ["Xin chào! Chào mừng bạn! Bạn muốn mua gì ạ?", "Hello! Welcome! What would you like to buy?", ''],
    ["Tôi muốn mua một chiếc áo khoác.", "I would like to buy a coat.", ''],
    ["Tiến độ học tập", "Learning progress", ''],
    ["Theo dõi hành trình của bạn, duy trì thói quen và chinh phục mục tiêu!", "Track your journey, keep up the habit and reach your goals!", ''],
    ["Đạt ", "Reached ", ''],
    ["Kỷ lục: ", "Record: ", ''],
    ["XP = 20 mỗi bài hoàn thành + 5 mỗi câu luyện tập đúng. Cấp độ tăng sau mỗi 500 XP.", "XP = 20 per completed lesson + 5 per correct practice answer. Your level goes up every 500 XP.", ''],
    ["Tùy chỉnh trải nghiệm học tập và chế độ hiển thị theo nhu cầu của bạn.", "Customize your learning experience and display mode to suit your needs.", ''],
    ["🇨🇳 Trung – Hán Việt (Khuyên dùng cho người Việt)", "🇨🇳 Chinese – Sino-Vietnamese (recommended for Vietnamese learners)", ''],
    ["Trung (Hanzi + Pinyin) + Hán-Việt + Tiếng Việt", "Chinese (Hanzi + Pinyin) + Sino-Vietnamese + Vietnamese", ''],
    ["(Ẩn hoàn toàn tiếng Anh để tập trung vào gốc từ Hán-Việt)", "(English fully hidden to focus on the Sino-Vietnamese roots)", ''],
    ["🌐 Trung – Anh (Base Việt)", "🌐 Chinese – English (Vietnamese base)", ''],
    ["đầy đủ 4 thành phần", "all 4 components", ''],
    ["Trung + Hán-Việt + Tiếng Việt + Tiếng Anh", "Chinese + Sino-Vietnamese + Vietnamese + English", ''],
    ["Source Traceability: [SOURCE], [DERIVED], [PROPOSED] theo chuẩn HanziiNextGen.", "Source Traceability: [SOURCE], [DERIVED], [PROPOSED] following the HanziiNextGen standard.", ''],
    ["Từ vựng:", "Vocabulary:", ''],
    ["658 từ", "658 words", ''],
    ["136 điểm", "136 points", ''],
    ["214 bộ", "214 radicals", ''],
    ["ℹ️ Đây là bảng điều khiển admin tối giản, chỉ hiển thị số liệu tổng quan từ các API hiện có.", "ℹ️ This is a minimal admin dashboard that only shows overview figures from the existing APIs.", ''],
    ["3 học viên + 1 admin (dữ liệu tĩnh, chưa có API /api/users)", "3 learners + 1 admin (static data; no /api/users API yet)", ''],
  ];

  // ---- Chuẩn bị bảng tra ----
  // Bỏ phần emoji/ký hiệu đầu chuỗi của bản Trung nếu bản Anh đã có (tránh lặp "🎧 … 🎧 …").
  const stripLead = (en, zh) => {
    const lead = (x) => (x.match(/^[^\p{L}\p{N}]+/u) || [''])[0];
    const l = lead(en);
    return l && lead(zh) === l ? zh.slice(l.length) : zh;
  };
  const toLabel = (en, zh) => {
    if (!zh) return en;
    zh = stripLead(en, zh);
    return en.length > 38 ? en + ' (' + zh + ')' : en + ' ' + zh;
  };
  // Cụm "đầu câu" (kết thúc bằng khoảng trắng, "(", "#"): chỉ dùng tiếng Anh để câu không bị chèn chữ Trung giữa chừng.
  const isFragment = (vi) => /[\s(#$]$/.test(vi);
  const exact = new Map();
  const partial = [];
  for (const [vi, en, zh] of DICT) {
    const key = vi.charAt(0) === '=' ? vi.slice(1) : vi;
    const shown = VI_MODE ? key : en;
    const label = isFragment(vi) ? shown : toLabel(shown, zh);
    if (vi.charAt(0) === '=') exact.set(key, label);
    else partial.push([vi, label]);
  }
  partial.sort((a, b) => b[0].length - a[0].length);

  const VI_CHARS = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđĐ]/i;
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);

  // Patterns with numbers ("Bài 4" -> "Lesson 4 第4课"); applied before the dictionary.
  const RULES = [
    [/(?<![\p{L}\d])Bài (\d+)(?![\p{L}\d])/gu, 'Lesson $1 第$1课'],
    [/(\d+) chữ(?![\p{L}])/gu, '$1 chars $1字'],
    [/\((\d+) nét\)/gu, '($1 strokes $1画)'],
    [/(\d+) nét(?![\p{L}])/gu, '$1 strokes $1画'],
    [/(\d+)\/(\d+) câu đúng(?![\p{L}])/gu, '$1/$2 correct 正确'],
    [/Đạt (\d+)% lộ trình/gu, '$1% of the path completed 已完成$1%'],
    [/Kỷ lục: (\d+) ngày/gu, 'Best: $1 days 最长：$1天'],
    [/(\d+) ngày(?![\p{L}])/gu, '$1 days $1天'],
    [/(\d+) \/ (\d+) XP — còn (\d+) XP để lên Lv\. (\d+)/gu, '$1 / $2 XP — $3 XP to Lv. $4 距 Lv. $4 还差 $3 XP'],
    [/(\d+)\/(\d+) bài(?![\p{L}])/gu, '$1/$2 lessons $1/$2课'],
  ];

  // Same number patterns for Vietnamese learners: keep the Vietnamese, add the Chinese (lookaheads stop double-adding).
  const RULES_VI = [
    [/(?<![\p{L}\d])Bài (\d+)(?![\p{L}\d])(?! 第)/gu, 'Bài $1 第$1课'],
    [/(\d+) chữ(?![\p{L}])(?! \d+字)/gu, '$1 chữ $1字'],
    [/(\d+) nét(?![\p{L}])(?! \d+画)/gu, '$1 nét $1画'],
    [/(\d+) ngày(?![\p{L}])(?! \d+天)/gu, '$1 ngày $1天'],
    [/(\d+)\/(\d+) bài(?![\p{L}])(?! \d+\/\d+课)/gu, '$1/$2 bài $1/$2课'],
  ];

  function translateString(str) {
    if (!str || !VI_CHARS.test(str)) return str;
    const trimmed = str.trim();
    if (exact.has(trimmed)) return str.replace(trimmed, exact.get(trimmed));
    let out = str;
    for (const [vi, label] of partial) {
      if (VI_MODE && out.indexOf(label) !== -1) continue; // already labelled — never add the Chinese twice
      if (out.indexOf(vi) !== -1) out = out.split(vi).join(label);
    }
    if (VI_MODE) return RULES_VI.reduce((acc, [re, to]) => acc.replace(re, to), out);
    // number patterns run last so they never break dictionary phrases that contain "Bài 1" etc.
    return RULES.reduce((acc, [re, to]) => acc.replace(re, to), out);
  }

  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];

  // Vietnamese mode adds the Chinese label to a Vietnamese phrase ("Giáo trình" -> "Giáo trình 教材"). Skip it when the label is already
  // on screen next to the phrase (a <span class="zh"> sibling) or in the same text, so the Chinese never shows twice.
  const CJK_RUN = /[㐀-鿿]+/g;
  function doublesChinese(node, translated) {
    const before = node.nodeValue; const added = (translated.match(CJK_RUN) || []);
    if (!added.length) return false;
    if (CJK_RUN.test(before)) { CJK_RUN.lastIndex = 0; return true; }       // the text already carries its own Chinese
    CJK_RUN.lastIndex = 0;
    let box = node.parentElement; const own = (box && box.textContent || '').replace(before, '');
    if (box && CJK_RUN.test(own)) { CJK_RUN.lastIndex = 0; return true; }
    CJK_RUN.lastIndex = 0;
    box = box && box.parentElement;
    if (box && (box.textContent || '').length < 90) { const around = box.textContent.replace(before, ''); const hit = CJK_RUN.test(around); CJK_RUN.lastIndex = 0; return hit; }
    return false;
  }

  function translateNode(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) {
      const p = root.parentNode;
      if (p && SKIP_TAGS.has(p.nodeName)) return;
      if (p && p.closest && p.closest('[data-no-i18n], .dlg-pinyin, .vp-pinyin, .vp-item-pinyin, .vp-ex-py, .dlg-word-pinyin, rt')) return;
      const t = translateString(root.nodeValue);
      if (t !== root.nodeValue && !(VI_MODE && doublesChinese(root, t))) root.nodeValue = t;
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE || SKIP_TAGS.has(root.nodeName)) return;
    if (root.closest && root.closest('[data-no-i18n]')) return;
    for (const a of ATTRS) {
      if (root.hasAttribute && root.hasAttribute(a)) {
        const v = root.getAttribute(a);
        const t = translateString(v);
        if (t !== v) root.setAttribute(a, t);
      }
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode(n) {
        if (n.nodeType === Node.ELEMENT_NODE) {
          return SKIP_TAGS.has(n.nodeName) || n.hasAttribute('data-no-i18n')
            ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach(translateNode);
    // thuộc tính của các phần tử con
    root.querySelectorAll('[placeholder],[title],[aria-label],[alt]').forEach((el) => {
      for (const a of ATTRS) {
        if (el.hasAttribute(a)) {
          const v = el.getAttribute(a);
          const t = translateString(v);
          if (t !== v) el.setAttribute(a, t);
        }
      }
    });
  }

  let observer = null;
  let scheduled = false;
  const pending = new Set();

  function flush() {
    scheduled = false;
    if (!observer) return;
    // disconnect() throws away records that were queued but not yet delivered (e.g. a page rendered in the same
    // tick); collect them first or those nodes would never be translated.
    observer.takeRecords().forEach((m) => {
      if (m.type === 'characterData') pending.add(m.target);
      else m.addedNodes.forEach((n) => pending.add(n));
    });
    observer.disconnect();
    try {
      pending.forEach((n) => { if (n.isConnected !== false) translateNode(n); });
    } finally {
      pending.clear();
      observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    }
    const t = translateString(document.title);
    if (t !== document.title) document.title = t;
  }

  function init() {
    document.documentElement.setAttribute('lang', VI_MODE ? 'vi' : 'en');
    observer = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'characterData') pending.add(m.target);
        else m.addedNodes.forEach((n) => pending.add(n));
      }
      if (!scheduled) { scheduled = true; Promise.resolve().then(flush); }
    });
    pending.add(document.body);
    flush();
  }

  window.I18N = { translateString, DICT };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
