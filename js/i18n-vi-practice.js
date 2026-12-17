// Vietnamese labels for the Practice tabs (practice2.js: flashcards, look-alikes, build the word, pinyin, find the word, results) and
// for lesson widgets that were still English for "Chinese – Vietnamese" learners. Extends window.I18N_VI (see i18n-vi-dict.js / i18n-vi.js).
// Keys are the exact English part of a bilingual label; the Chinese part is kept by the engine.
(function () {
  'use strict';
  const d = window.I18N_VI;
  if (!d) return;
  const P = (re, to) => d.PATTERNS.push([re, to]);
  Object.assign(d.EXACT, {
    // ---- Practice hub (practice2.js)
    'You can do it!': 'Cố lên nào!', 'Check your learning with interactive exercises.': 'Kiểm tra kiến thức bằng các bài tập tương tác.',
    'All lessons': 'Tất cả bài học', 'Look-alikes': 'Phân biệt chữ', 'Build the word': 'Xếp chữ thành từ', 'Find the word': 'Tìm từ trong câu',
    'Flashcards': 'Thẻ ghi nhớ', 'Listening': 'Nghe', 'Reading': 'Đọc hiểu', 'Speaking': 'Nói', 'Characters': 'Chữ Hán',
    'Current Practice': 'Bài đang luyện', 'Practice Progress': 'Tiến độ luyện tập', 'Questions completed': 'Số câu đã làm',
    'Other Practice Modes': 'Các dạng luyện tập khác', 'Mixed Practice': 'Luyện tổng hợp', 'All topics from this lesson': 'Tất cả dạng bài của bài này',
    'Retry mistakes': 'Làm lại câu sai', 'Question Navigation': 'Chuyển câu hỏi', 'Show Pinyin': 'Hiện pinyin', 'Show Translation': 'Hiện bản dịch',
    'Play audio': 'Phát âm thanh', 'Lesson context': 'Ngữ cảnh bài học', 'Previous': 'Câu trước', 'Hint': 'Gợi ý', 'Next': 'Tiếp', 'Finish': 'Hoàn thành',
    'Well done!': 'Làm tốt lắm!', 'Undo': 'Hoàn tác', 'Words built': 'Từ đã ghép', 'Words known': 'Từ đã nhớ', 'Saved in this browser': 'Đã lưu trong trình duyệt này',
    'Next word': 'Từ tiếp theo', 'Check': 'Kiểm tra', 'Skip': 'Bỏ qua', 'Mixed': 'Tổng hợp', 'Mixed practice': 'Luyện tổng hợp',
    // titles + prompts of the generated exercises
    'Listening Practice': 'Luyện nghe', 'Grammar Practice': 'Luyện ngữ pháp', 'Characters Practice': 'Luyện chữ Hán', 'Characters & Pinyin': 'Chữ Hán và pinyin',
    'Find the Word in the Sentence': 'Tìm từ trong câu', 'Build the Word': 'Xếp chữ thành từ', 'Spot the Right Character': 'Chọn chữ viết đúng',
    'Listen to the sentence and choose its meaning.': 'Nghe câu và chọn nghĩa của câu.',
    'Tap to listen. You can replay as often as you like.': 'Chạm để nghe. Bạn có thể nghe lại bao nhiêu lần tùy thích.',
    'Choose the word that completes the sentence.': 'Chọn từ hoàn thành câu.', 'Choose the correct Chinese characters.': 'Chọn chữ Hán đúng.',
    'Choose the correct pinyin (the tones count!).': 'Chọn pinyin đúng (chú ý thanh điệu!).', 'Choose the correct meaning of the word.': 'Chọn nghĩa đúng của từ.',
    'Choose the character that is written correctly.': 'Chọn chữ được viết đúng.', 'Choose the Chinese characters for this pinyin.': 'Chọn chữ Hán ứng với pinyin này.',
    'Tap the characters in the right order to write the word.': 'Chạm các chữ theo đúng thứ tự để viết thành từ.',
    'Listen to the audio and choose the word you heard.': 'Nghe âm thanh và chọn từ bạn nghe được.', 'Read the question and choose the correct answer.': 'Đọc câu hỏi và chọn đáp án đúng.',
    'Flip each card, say the word, then mark whether you know it.': 'Lật từng thẻ, đọc to từ rồi đánh dấu bạn đã biết hay chưa.',
    'Tap to flip': 'Chạm để lật thẻ', 'Tap to see pinyin and meaning': 'Chạm để xem pinyin và nghĩa',
    'Hold… tap to record': 'Chạm để ghi âm', 'Hold… tap to record ': 'Chạm để ghi âm', 'Play model': 'Nghe mẫu',
    'Official sample paper': 'Đề thi mẫu chính thức', 'HSK 1 · Official Sample Paper': 'HSK 1 · Đề thi mẫu chính thức', 'HSK 2 · Official Sample Paper': 'HSK 2 · Đề thi mẫu chính thức',
    'HSK 3 · Official Sample Paper': 'HSK 3 · Đề thi mẫu chính thức',
    // ---- lesson player widgets
    'Match': 'Nối', 'True/False': 'Đúng/Sai', 'Fill-in': 'Điền từ', 'Initials': 'Thanh mẫu', 'Finals': 'Vận mẫu',
    'Key words': 'Từ khóa', 'Check yourself': 'Tự kiểm tra', 'Practice the Bonus words': 'Luyện các từ trong phần mở rộng', 'What the video teaches': 'Nội dung video',
    'New words audio': 'Nghe từ mới', 'Favorite': 'Yêu thích', 'Bookmark': 'Đánh dấu',
    'Print a writing practice sheet for every word in this lesson': 'In phiếu tập viết cho mọi từ trong bài này',
    'Recording for this page': 'Ghi âm cho trang này', 'Audio is not available for this part yet.': 'Phần này chưa có âm thanh.',
    'I Understand and Can Use': 'Tôi hiểu và biết dùng', 'Points I Need to Improve': 'Những điểm tôi cần cải thiện',
    'Belarus': 'Belarus',
    'Loading strokes…': 'Đang tải các nét…', 'Vocabulary Learning': 'Học từ vựng', 'You': 'Bạn', '小语 (example)': '小语 (ví dụ)',
    'breadcrumb': 'đường dẫn', 'Great job!': 'Tuyệt vời!', 'Detailed explanation': 'Giải thích chi tiết',
    'Hide the left menu (Ctrl+B)': 'Ẩn menu trái (Ctrl+B)', 'Show the left menu (Ctrl+B)': 'Hiện menu trái (Ctrl+B)',
  });
  P(/^(\d+) correct$/, '$1 đúng');
  P(/^(\d+) \/ (\d+) correct$/, '$1 / $2 đúng');
  P(/^\+(\d+) XP · (\d+) to review$/, '+$1 XP · $2 câu cần ôn');
  P(/^(\d+) questions?$/, '$1 câu hỏi');
  P(/^(\d+) question\(s\) answered wrong this session$/, '$1 câu làm sai trong lượt này');
  P(/^Word (\d+) \/ (\d+)$/, 'Từ $1 / $2');
  P(/^Card (\d+) \/ (\d+) · known (\d+) \/ (\d+)$/, 'Thẻ $1 / $2 · đã biết $3 / $4');
  P(/^Card (\d+) \/ (\d+) · known$/, 'Thẻ $1 / $2 · đã biết');
  P(/^Card (\d+) \/ (\d+)$/, 'Thẻ $1 / $2');
  P(/^radical: (\d+) strokes?$/, 'bộ thủ: $1 nét');
  P(/^(\d+) words?$/, '$1 từ');
  P(/^Lesson (\d+)$/, 'Bài $1');
  P(/^The real HSK sample paper: (\d+) questions with the official recording and answer key\.$/, 'Đề thi mẫu thật của HSK: $1 câu, kèm bản ghi âm chính thức và đáp án.');
  P(/^(\w+) series $/, 'Nhóm $1');
  P(/^(\d+) characters$/, '$1 chữ');
  P(/^strokes, rules, radicals$/, 'nét, quy tắc, bộ thủ');
  P(/^Comparative Sentences \((\d+)\)$/, 'Câu so sánh ($1)');
  P(/^Double-Object Sentences \((\d+)\)$/, 'Câu hai tân ngữ ($1)');
  P(/^Existential Sentences \((\d+)\)$/, 'Câu tồn hiện ($1)');
  P(/^(.+) • Lesson (\d+)$/, '$1 • Bài $2');
  P(/^Which word in the sentence means “(.+)”\?$/, 'Từ nào trong câu có nghĩa là “$1”?');
  P(/^(\S+) is$/, '$1 là');
  P(/^Print all (\d+) characters$/, 'In tất cả $1 chữ');
  P(/^Print this group \((\d+)\)$/, 'In nhóm này ($1)');
  P(/^My learning performance from Lessons (\d+)[–-](\d+)$/, 'Kết quả học tập của tôi từ Bài $1–$2');
  P(/^Remembered (\d+) \/ (\d+) · tap a word you can remember and use$/, 'Đã nhớ $1 / $2 · chạm vào từ bạn đã nhớ và biết dùng');
})();
