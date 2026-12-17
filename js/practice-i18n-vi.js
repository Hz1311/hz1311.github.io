/* practice-i18n-vi.js — Vietnamese version of the Practice screens (vocab-practice.js, practice-overview.js).
 * Used only when the learner is set to "Chinese – Vietnamese" (App.lang === 'VI'). It rewrites the English part of the
 * generated HTML (text and aria-label/title only) and keeps the Chinese part of every bilingual label, like i18n-vi.js does.
 * Word meanings are not handled here: the server already sends them in the learner's language.
 * Known gap: the English glosses of single characters / components come from the Make Me a Hanzi data and stay in English. */
(function () {
  'use strict';
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reEsc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // ---- exact phrases (English -> Vietnamese). Longest phrase wins. ----
  const PHRASES = {
    'Sentence Order (HSK 1)': 'Sắp xếp câu (HSK 1)', 'Correct Sentence': 'Chọn câu đúng', 'Put the words in the right order (HSK 1).': 'Sắp xếp các từ thành câu đúng (HSK 1).', 'Choose the sentence with correct grammar (HSK 1).': 'Chọn câu đúng ngữ pháp (HSK 1).', 'Choose the sentence with correct grammar': 'Chọn câu đúng ngữ pháp', 'Subject + time + place + verb + object.': 'Chủ ngữ + thời gian + địa điểm + động từ + tân ngữ.', 'Check the word order and the small words 的, 了, 吗, 在.': 'Kiểm tra trật tự từ và các từ nhỏ 的, 了, 吗, 在.',
    'Choose the Word': 'Chọn từ', 'Question & Answer': 'Hỏi – đáp', 'Numbers, Dates & Time': 'Số, ngày, giờ', 'Listen & Reply': 'Nghe và đáp lại',
    'Choose the word that fills the blank (HSK 1).': 'Chọn từ điền vào chỗ trống (HSK 1).', 'Read a question and choose the right reply (HSK 1).': 'Đọc câu hỏi và chọn câu trả lời phù hợp (HSK 1).',
    'Say and write numbers, dates, time and money (HSK 1).': 'Đọc và viết số, ngày tháng, giờ và tiền (HSK 1).', 'Listen to a question and choose the right reply (HSK 1).': 'Nghe câu hỏi và chọn câu trả lời phù hợp (HSK 1).',
    'Read the whole sentence, then pick the word that fits.': 'Đọc cả câu rồi chọn từ phù hợp.', 'Think about what the question asks: who, what, where, how much?': 'Nghĩ xem câu hỏi hỏi gì: ai, cái gì, ở đâu, bao nhiêu?', 'Say the number in your head first, then match it.': 'Đọc thầm số trước rồi hãy chọn.',
    // extra practice paper (data/exam-extra.json)
    'HSK 1 · Extra Practice 补充练习': 'HSK 1 · Luyện thêm 补充练习', 'Extra practice · Bài tập luyện thêm · 补充练习': 'Bài tập luyện thêm · 补充练习',
    'Listen to the question and choose the reply': 'Nghe câu hỏi và chọn câu trả lời phù hợp', 'Choose the word to fill in the blank': 'Chọn từ điền vào chỗ trống',
    'Choose the best answer to the question': 'Chọn câu trả lời phù hợp với câu hỏi', 'Choose the correct way to say or write it': 'Chọn cách đọc hoặc cách viết đúng',
    // hub
    'Vocabulary Practice': 'Luyện từ vựng', 'Build your word knowledge, one question at a time.': 'Củng cố vốn từ, từng câu một.',
    'Start Practice': 'Bắt đầu luyện tập', 'More practice types': 'Các dạng luyện tập khác', 'Choose practice mode': 'Chọn dạng luyện tập',
    'Meaning Choice': 'Chọn nghĩa', 'Word Match': 'Ghép từ', 'Listen & Identify': 'Nghe và nhận diện', 'Fill in the Word': 'Điền từ', 'Character Insights': 'Phân tích chữ Hán',
    'Choose the correct English meaning for the word.': 'Chọn nghĩa tiếng Việt đúng của từ.',
    'Match each Chinese word with its English meaning.': 'Ghép mỗi từ tiếng Trung với nghĩa tiếng Việt của nó.',
    'Listen to the audio and choose the correct word.': 'Nghe âm thanh và chọn từ đúng.',
    'Fill in the missing part to complete the word.': 'Điền phần còn thiếu để hoàn thành từ.',
    "Explore a character's meaning and sound through its components.": 'Khám phá nghĩa và âm của chữ qua các bộ phận cấu tạo.',
    'Not enough words in this lesson for this practice yet.': 'Bài này chưa đủ từ cho dạng luyện tập này.',
    'Skill:': 'Kỹ năng:', 'Word meaning': 'Nghĩa của từ', 'Word recognition': 'Nhận diện từ', 'Listening comprehension': 'Nghe hiểu',
    'Vocabulary application': 'Vận dụng từ vựng', 'Character structure': 'Cấu tạo chữ',
    'mastered': 'đã thuộc', 'Lesson words': 'Từ vựng bài này', 'Your progress': 'Tiến độ của bạn',
    'Mistakes to review': 'Từ sai cần ôn', 'words need review.': 'từ cần ôn.', 'word needs review.': 'từ cần ôn.',
    'No mistakes yet. Words you miss will appear here.': 'Chưa có lỗi sai. Từ bạn làm sai sẽ hiện ở đây.',
    'Mixed review': 'Ôn tổng hợp', 'Review words': 'Ôn từ sai', 'Times missed': 'Số lần sai', 'Correct in a row': 'Đúng liên tiếp',
    'Foundation': 'Nền tảng', 'HSK level': 'Cấp độ HSK', 'Show pinyin': 'Hiện pinyin', 'Review type': 'Dạng ôn',
    'Sound effects': 'Âm thanh hiệu ứng', 'Play audio': 'Phát âm thanh', 'Lesson': 'Bài',
    // frame
    'Question': 'Câu', 'Exit': 'Thoát', 'Previous question': 'Câu trước', 'Previous': 'Câu trước', 'Previous step': 'Bước trước', 'Next step': 'Bước sau', 'Lesson Progress': 'Tiến độ bài học',
    'Words': 'Từ', 'Learning Tip': 'Mẹo học', 'Next question': 'Câu tiếp theo', 'See results': 'Xem kết quả', 'Report issue': 'Báo lỗi',
    'Out of hearts: XP is reset to 0. Keep practising — no more XP this time.': 'Hết tim: kinh nghiệm về 0. Bạn vẫn có thể tiếp tục làm bài nhưng sẽ không được cộng kinh nghiệm nữa.', 'Correct!': 'Chính xác!', 'Not quite!': 'Chưa đúng!',
    'Check:': 'Xem lại:', 'All pairs matched!': 'Đã ghép đúng tất cả!', 'You heard': 'Bạn vừa nghe',
    'Number built from the counting rule (app-generated)': 'Số tạo theo quy tắc đếm (do app tạo)',
    'Make Me a Hanzi (app data, not from the textbook).': 'Make Me a Hanzi (dữ liệu của app, không phải từ giáo trình).', 'Component data:': 'Dữ liệu bộ phận:',
    // meaning choice
    'Choose the correct meaning': 'Chọn nghĩa đúng', 'What does this word mean?': 'Từ này có nghĩa là gì?', 'Choose the matching word': 'Chọn từ tương ứng',
    'Which Chinese word matches this meaning?': 'Từ tiếng Trung nào khớp với nghĩa này?', 'Which word has this pinyin?': 'Từ nào có pinyin này?',
    'Another context': 'Ngữ cảnh khác', 'Listen and choose the word you hear in the sentence': 'Nghe câu và chọn từ bạn nghe thấy trong câu', 'Leave this session?': 'Thoát phiên học này?', 'You have unfinished work. Would you like to save your progress before leaving?': 'Bạn còn bài làm dở. Bạn có muốn lưu tiến độ trước khi thoát không?', 'Save & Exit': 'Lưu và thoát', 'Resume from this point next time.': 'Lần sau làm tiếp từ chỗ này.', 'Exit Without Saving': 'Thoát không lưu', 'Unsaved answers from this session will be lost.': 'Các câu trả lời chưa lưu của phiên này sẽ mất.', 'Leaving without saving will discard unsaved changes.': 'Thoát không lưu sẽ bỏ các thay đổi chưa lưu.', 'Keep Learning': 'Tiếp tục học', '% complete': '% hoàn thành', 'Continue where you left off?': 'Tiếp tục phần đang làm dở?', 'You have an unfinished session. Choose how you want to begin.': 'Bạn có một phiên làm dở. Hãy chọn cách bắt đầu.', 'Resume at question': 'Làm tiếp ở câu', 'Restart from question 1': 'Làm lại từ câu 1', 'Starting over will replace the saved attempt.': 'Làm lại sẽ ghi đè phần đã lưu.', 'Last saved just now': 'Vừa lưu xong', 'Last saved': 'Lưu lần cuối', 'min ago': 'phút trước', 'min left': 'phút còn lại', 'Cancel': 'Hủy', 'Start Over': 'Làm lại từ đầu', 'More Exercises': 'Bài tập thêm', 'More exercises': 'Bài tập thêm', 'Flashcards': 'Thẻ từ', 'Spot the Right Character': 'Tìm đúng chữ Hán', 'Character to Pinyin': 'Chữ Hán sang pinyin', 'Pinyin to Characters': 'Pinyin sang chữ Hán', 'Find the Word in the Sentence': 'Tìm từ trong câu', 'Build the Word from Characters': 'Ghép từ từ các chữ Hán', 'Lesson Quiz': 'Trắc nghiệm bài học', 'Review and remember vocabulary with flashcards.': 'Ôn và ghi nhớ từ vựng bằng thẻ từ.', 'Tell similar-looking characters apart.': 'Phân biệt các chữ Hán giống nhau.', 'Match the Chinese character with the correct pinyin.': 'Nối chữ Hán với pinyin đúng.', 'Match the pinyin with the right Chinese word.': 'Nối pinyin với từ tiếng Trung đúng.', 'Tap the word in the sentence.': 'Chạm vào từ trong câu.', 'Put the characters in the right order.': 'Sắp xếp các chữ Hán đúng thứ tự.', 'Flip the card, then rate how well you remember it.': 'Lật thẻ rồi đánh giá mức độ nhớ.', 'Tell look-alike characters apart.': 'Phân biệt chữ Hán dễ nhầm.', 'Look at the character, choose the pinyin.': 'Nhìn chữ Hán, chọn pinyin.', 'Look at the pinyin, choose the characters.': 'Nhìn pinyin, chọn chữ Hán.', 'Tap the word directly in the sentence.': 'Chạm trực tiếp vào từ trong câu.', 'Put the characters in the correct order.': 'Sắp xếp các chữ Hán đúng thứ tự.', 'Questions of this lesson.': 'Câu hỏi của bài học này.', 'Which character means': 'Chữ nào có nghĩa là', 'Choose the correct pinyin': 'Chọn pinyin đúng', 'Which characters match this pinyin?': 'Chữ Hán nào khớp với pinyin này?', 'Choose one option': 'Chọn một đáp án', 'Find the word for': 'Tìm từ chỉ', 'Show translation': 'Hiện bản dịch', 'Hide translation': 'Ẩn bản dịch', 'Build the word': 'Ghép từ', 'Tap the characters below to put them in the boxes.': 'Chạm vào các chữ Hán bên dưới để đặt vào ô.', 'Look closely at the top component.': 'Nhìn kỹ bộ phận phía trên.', 'Learning Tip': 'Mẹo học', 'Mini Lesson': 'Bài học nhỏ', 'Lesson focus': 'Trọng tâm bài học', 'Learning tips': 'Mẹo học', 'Mini lessons': 'Kiến thức nhỏ', 'Today’s deck': 'Bộ thẻ hôm nay', 'Mastery': 'Mức thuộc', 'Mastered': 'Đã thuộc', 'Learning': 'Đang học', 'To review': 'Cần ôn', 'Tap to flip': 'Chạm để lật', 'Again': 'Học lại', 'Good': 'Nhớ rồi', 'Easy': 'Rất dễ', 'Word meaning': 'Nghĩa của từ', 'Example sentences': 'Câu ví dụ', 'Usage & collocations': 'Cách dùng và kết hợp từ', 'Correct!': 'Chính xác!', 'Not quite.': 'Chưa đúng.', 'Listen': 'Nghe', 'Skip': 'Bỏ qua', 'Back': 'Quay lại', 'Check': 'Kiểm tra', 'Next': 'Tiếp theo', 'See results': 'Xem kết quả', 'Try again': 'Thử lại', 'Study again': 'Học lại', 'Back to list': 'Về danh sách', 'Well done!': 'Làm tốt lắm!', 'Keep practising': 'Cố gắng thêm', 'Out of hearts': 'Hết tim', 'Full screen': 'Toàn màn hình', 'Exit full screen': 'Thoát toàn màn hình', 'Unfinished practice': 'Bài luyện tập chưa xong', 'Continue': 'Làm tiếp', 'Start over': 'Làm lại từ đầu', 'Word in context': 'Từ trong ngữ cảnh', 'Which word completes this sentence?': 'Từ nào điền vào câu này?', 'Review · Lesson': 'Ôn tập · Bài', 'Review · Related characters': 'Ôn tập · Chữ liên quan', 'Related words': 'Từ liên quan', 'Which word also contains this character?': 'Từ nào cũng chứa chữ này?', 'Which related word has this meaning?': 'Từ liên quan nào có nghĩa này?', 'What does this related word mean?': 'Từ liên quan này có nghĩa là gì?',
    'Which word is written with this pinyin?': 'Từ nào được viết bằng pinyin này?', 'Choose the correct pinyin': 'Chọn pinyin đúng',
    'Pay attention to the meaning of the word, and choose the most appropriate option.': 'Chú ý nghĩa của từ và chọn đáp án phù hợp nhất.',
    // listen
    'Listen and choose the correct word': 'Nghe và chọn từ đúng', 'Listen and choose the meaning': 'Nghe và chọn nghĩa', 'Tap to listen': 'Chạm để nghe',
    'Play again': 'Nghe lại', 'Slow 0.75×': 'Chậm 0.75×', 'Choose an answer and it is checked right away.': 'Chọn đáp án là được kiểm tra ngay.',
    'Listening tips': 'Mẹo nghe', 'Listen for tone and syllables.': 'Hãy nghe thanh điệu và âm tiết.',
    'Listen for the tone and the syllables before you choose.': 'Nghe kỹ thanh điệu và âm tiết trước khi chọn.',
    // fill
    'Complete the missing character': 'Hoàn thành chữ còn thiếu', 'Show hint': 'Gợi ý', 'Word breakdown': 'Phân tích từ', 'Answer to reveal': 'Trả lời để xem', 'completed': 'đã hoàn thành',
    'Think about which character completes the word you hear and read.': 'Nghĩ xem chữ nào hoàn thành từ đang đọc.',
    // match
    'Match each word to its meaning': 'Ghép mỗi từ với nghĩa', 'Select a Chinese word, then its English meaning.': 'Chọn một từ tiếng Trung, rồi chọn nghĩa tiếng Việt của nó.',
    'Check matches': 'Kiểm tra', 'Reset pairs': 'Đặt lại', 'Matched pairs': 'Cặp đã ghép', 'Perfect streak': 'Chuỗi hoàn hảo',
    'Keep going!': 'Cố lên!', 'Great job!': 'Làm tốt lắm!', 'Almost!': 'Gần đúng rồi!',
    'Select a Chinese word first, then pick its English meaning on the right.': 'Chọn từ tiếng Trung trước, rồi chọn nghĩa tiếng Việt ở bên phải.',
    // write the word
    'Write the Word': 'Viết từ', 'Write the word for this meaning': 'Viết từ theo nghĩa này', 'See the English meaning, then write the word in Chinese characters or pinyin.': 'Xem nghĩa, rồi viết từ bằng chữ Hán hoặc pinyin.',
    'Meaning → Chinese / Pinyin': 'Nghĩa → chữ Hán / pinyin', 'Chinese Characters': 'Chữ Hán', 'Handwriting': 'Viết tay', 'Keyboard': 'Bàn phím', 'Chinese IME': 'Bộ gõ tiếng Trung',
    'Type Chinese characters using your computer keyboard': 'Gõ chữ Hán bằng bàn phím máy tính', 'Type the pinyin; tones are optional': 'Gõ pinyin; có thể bỏ dấu thanh',
    'Now choose the correct Chinese characters': 'Giờ hãy chọn đúng chữ Hán', 'Write each character stroke by stroke with your finger, mouse or pen': 'Viết từng chữ theo từng nét bằng ngón tay, chuột hoặc bút',
    'Press Enter to check, Enter again for the next question': 'Nhấn Enter để kiểm tra, nhấn Enter lần nữa để sang câu tiếp', 'Press Enter to check': 'Nhấn Enter để kiểm tra', 'Learning Tips': 'Mẹo học', 'Select Chinese Characters or Pinyin': 'Chọn chữ Hán hoặc pinyin', 'Type your answer': 'Nhập đáp án', 'Click Check Answer': 'Bấm Kiểm tra đáp án',
    'Write the first character': 'Viết chữ đầu tiên', 'Follow the stroke order': 'Viết đúng thứ tự nét', 'Finish every character': 'Viết hết các chữ',
    'Check Answer': 'Kiểm tra đáp án', 'Show answer': 'Xem đáp án', 'Start over': 'Viết lại', 'Previous': 'Trước', 'See results': 'Xem kết quả',
    'Your Progress': 'Tiến độ của bạn', 'Input Guide': 'Hướng dẫn nhập', 'Answer Explanation': 'Giải thích đáp án', 'Save & Exit': 'Lưu và thoát',
    'Check the answer to see the explanation.': 'Kiểm tra đáp án để xem giải thích.', 'Choose answer type': 'Chọn kiểu trả lời', 'Keyboard input': 'Nhập bằng bàn phím',
    'Choose the correct Chinese characters': 'Chọn đúng chữ Hán', 'Press Enter or click Check Answer': 'Nhấn Enter hoặc bấm Kiểm tra đáp án', 'Type your answer first.': 'Hãy nhập đáp án trước.',
    'Type Pinyin, then': 'Gõ pinyin, rồi', 'choose the Chinese characters': 'chọn chữ Hán', 'Type the Chinese characters directly.': 'Gõ thẳng chữ Hán.', 'Write it stroke by stroke!': 'Viết từng nét một nhé!',
    'Handwriting is not available here. Use the keyboard.': 'Ở đây chưa dùng được viết tay. Hãy dùng bàn phím.', 'Stroke data needs an Internet connection. Use the keyboard instead.': 'Dữ liệu nét cần Internet. Hãy dùng bàn phím.',
    'Correct!': 'Chính xác!', 'Not quite.': 'Chưa đúng.', 'Listen': 'Nghe', 'completed / question': 'đã xong / câu',
    // insights
    'Break down the character': 'Phân tích chữ', 'Which component gives the sound clue?': 'Bộ phận nào gợi âm?', 'Which component suggests the meaning?': 'Bộ phận nào gợi nghĩa?',
    'Memory tip': 'Mẹo nhớ', 'Meaning + Sound = Character': 'Nghĩa + Âm = Chữ', 'Related characters': 'Chữ liên quan',
    'Answer the question to see related characters.': 'Trả lời câu hỏi để xem các chữ liên quan.', 'Practice strokes': 'Luyện nét',
    'Characters with the same': 'Chữ có cùng', 'component': 'bộ phận', 'Look for the part that hints at the': 'Tìm bộ phận gợi', 'and the part that hints at the': 'và bộ phận gợi',
    'Stroke data needs an Internet connection.': 'Dữ liệu nét cần có Internet.', 'Animate': 'Xem nét', 'Trace it': 'Tự viết', 'Close': 'Đóng',
    'Sound + meaning': 'Hình thanh', 'Picture': 'Tượng hình', 'Ideas combined': 'Hội ý', 'Idea shown by a mark': 'Chỉ sự',
    ': it started as a drawing of the thing.': ': ban đầu là hình vẽ của vật.', 'Radical': 'Bộ thủ', 'meaning part': 'bộ gợi nghĩa', 'sound part': 'bộ gợi âm',
    'Meaning': 'Nghĩa', 'Sound': 'Âm', 'hints the': 'gợi', 'suggests the meaning': 'gợi nghĩa', 'gives a sound clue': 'gợi âm', 'gives the sound clue': 'gợi âm',
    'is the meaning part': 'là bộ gợi nghĩa', 'is the sound part': 'là bộ gợi âm', '(meaning:': '(nghĩa:', '(sound:': '(âm:', '(sound part)': '(bộ gợi âm)',
    'together meaning': 'ghép lại nghĩa là', 'means': 'nghĩa là',
    // result
    'correct': 'đúng', 'Out of hearts!': 'Hết tim!', 'XP was reset to 0 — start a new attempt to earn XP again.': 'Kinh nghiệm đã về 0 — hãy làm lượt mới để được cộng kinh nghiệm lại.', 'Start a new attempt to keep practising.': 'Hãy bắt đầu lượt mới để tiếp tục luyện tập.',
    'Review your mistakes': 'Xem lại các câu sai', 'Practise mistakes': 'Luyện lại câu sai', 'Start again': 'Làm lại', 'Try again': 'Làm lại',
    'Back to modes': 'Về danh sách dạng bài', 'Perfect round!': 'Hoàn hảo!', 'Cleared from your mistakes': 'Đã xoá khỏi danh sách sai', 'still to review.': 'còn cần ôn.',
    'Fill': 'Điền', 'Match': 'Ghép', 'Listen': 'Nghe', 'Insights': 'Chữ Hán',
    // overview
    'Practice': 'Luyện tập', "Train what you've learned, one step at a time.": 'Ôn luyện những gì đã học, từng bước một.', 'Ready to practice?': 'Sẵn sàng luyện tập chưa?',
    'Choose a lesson and build your skills.': 'Chọn một bài học và rèn kỹ năng.', 'Choose your lesson': 'Chọn bài học', 'Practice by skill': 'Luyện theo kỹ năng',
    'Vocabulary': 'Từ vựng', 'Characters': 'Chữ Hán', 'Grammar': 'Ngữ pháp', 'Listening': 'Nghe', 'Reading': 'Đọc', 'Speaking': 'Nói',
    'Discover how Chinese characters are built and written.': 'Khám phá cách chữ Hán được cấu tạo và viết.', 'Characters Practice': 'Luyện chữ Hán',
    'Radical Recognition': 'Nhận diện bộ thủ', 'Recognize the radicals in a character.': 'Nhận biết bộ thủ trong một chữ.',
    'Character Breakdown': 'Tách chữ Hán', 'Break a character into its components.': 'Tách một chữ thành các bộ phận.',
    'Stroke Order': 'Thứ tự nét', 'Practice the correct stroke order.': 'Luyện viết đúng thứ tự nét.',
    'Character Building': 'Ghép chữ Hán', 'Build characters by combining components.': 'Ghép các bộ phận để tạo thành chữ.',
    'Pictograph Match': 'Ghép chữ tượng hình', 'Match pictographs with their characters.': 'Ghép hình tượng hình với chữ tương ứng.',
    'Character Family': 'Họ chữ cùng bộ', 'Learn characters with the same component.': 'Học các chữ có cùng bộ phận.',
    'Lesson characters': 'Chữ Hán trong bài', 'Not mastered': 'Chưa thuộc', 'Mastered': 'Đã thuộc', 'Review writing': 'Ôn chữ',
    'to review': 'cần ôn', 'characters': 'chữ', 'character': 'chữ', 'Radical details': 'Chi tiết bộ thủ', 'Mastery': 'Mức độ thành thạo',
    'Which radical does this character contain?': 'Chữ này chứa bộ thủ nào?', 'is the radical in': 'là bộ thủ trong',
    'Answer the question to see the radical details.': 'Trả lời câu hỏi để xem chi tiết bộ thủ.', 'No characters.': 'Không có chữ nào.',
    'Not enough characters for this practice yet.': 'Chưa đủ chữ cho dạng luyện tập này.',
    'Discover how a character is built from meaning and sound components.': 'Khám phá cách một chữ được tạo từ bộ gợi nghĩa và bộ gợi âm.',
    'Which component hints at pronunciation?': 'Bộ phận nào gợi cách đọc?', 'Which component hints at meaning?': 'Bộ phận nào gợi nghĩa?',
    'is the sound component.': 'là bộ gợi âm.', 'is the meaning component.': 'là bộ gợi nghĩa.', 'Remember': 'Ghi nhớ',
    'The phonetic component gives a clue to the pronunciation, but it may not have an identical tone.': 'Bộ gợi âm cho manh mối về cách đọc, nhưng thanh điệu có thể không giống hệt.',
    'The meaning component hints at what the character is about.': 'Bộ gợi nghĩa cho biết chữ nói về lĩnh vực gì.',
    'Compare characters': 'So sánh các chữ', 'These characters all use': 'Các chữ này đều dùng', 'as a common component.': 'làm bộ phận chung.',
    'Stroke practice': 'Luyện nét', 'Answer the question to compare characters.': 'Trả lời câu hỏi để so sánh các chữ.',
    'Trace each stroke in the correct order': 'Tô từng nét theo đúng thứ tự', 'Play animation': 'Xem hoạt ảnh', 'Show guide': 'Hiện nét mờ', 'Undo': 'Hoàn tác', 'Clear': 'Xoá viết lại',
    'Brush style': 'Kiểu cọ', 'Writing practice': 'Luyện viết', 'Stroke sequence': 'Trình tự nét', 'Trace accuracy': 'Độ chính xác', 'Next character': 'Chữ tiếp theo',
    'Well done!': 'Làm tốt lắm!', 'Keep practising': 'Hãy luyện thêm', 'Practice round:': 'Lượt tập thêm:', 'Not that stroke. Try again.': 'Chưa đúng nét. Hãy thử lại.',
    'Stroke names are worked out by the app from the stroke shapes and may differ from the textbook.': 'Tên nét do app tự xác định theo hình dạng nét, có thể khác giáo trình.',
    'Build the character from its components': 'Ghép các bộ phận thành chữ', 'Components': 'Bộ phận', 'Component Bank': 'Kho bộ phận', 'Check character': 'Kiểm tra chữ',
    'Build progress': 'Tiến độ ghép chữ', 'Answer the question to see the components.': 'Trả lời để xem các bộ phận.', 'Fill every box first.': 'Hãy điền đủ các ô trước.',
    'Which Chinese character matches the picture?': 'Chữ Hán nào khớp với hình?', 'Visual memory': 'Ghi nhớ bằng hình', 'The picture helps you remember': 'Hình ảnh giúp bạn nhớ chữ',
    'Illustration is an emoji added by the app.': 'Hình minh họa là biểu tượng cảm xúc do app thêm.', 'Answer the question to see the visual memory aid.': 'Trả lời để xem gợi ý ghi nhớ bằng hình.',
    'Progress': 'Tiến độ', 'Shared component': 'Bộ phận chung', 'Select the 3 characters that share the': 'Chọn 3 chữ có chung', 'all contain': 'đều chứa',
    'A shared component can help you spot patterns.': 'Bộ phận chung giúp bạn nhận ra quy luật.', 'Answer the question to see the family.': 'Trả lời để xem họ chữ.',
    'Build correct sentences with confidence.': 'Tự tin đặt câu đúng.', 'Grammar Practice': 'Luyện ngữ pháp', 'Fill in the Blank': 'Điền vào chỗ trống',
    'Fill in the blank with the correct word.': 'Điền từ đúng vào chỗ trống.', 'Sentence Building': 'Sắp xếp câu', 'Arrange the words to make a correct sentence.': 'Sắp xếp các từ thành câu đúng.',
    'Error Correction': 'Sửa câu sai', 'Find and correct the mistake in the sentence.': 'Tìm và sửa lỗi trong câu.', 'Sentence Translation': 'Dịch câu',
    'Translate the English sentence into Chinese.': 'Dịch câu tiếng Việt sang tiếng Trung.', 'Grammar Choice': 'Chọn ngữ pháp', 'Choose the correct word to complete the sentence.': 'Chọn từ đúng để hoàn thành câu.',
    'Dialogue Completion': 'Hoàn thành hội thoại', 'Complete the dialogue with the correct sentence.': 'Hoàn thành hội thoại bằng câu đúng.',
    'This lesson has no usable example sentences yet.': 'Bài này chưa có câu ví dụ dùng được.', 'Grammar points': 'Điểm ngữ pháp', 'No grammar points in this lesson.': 'Bài này chưa có điểm ngữ pháp.',
    'sentences': 'câu', 'sentence': 'câu', 'Choose the missing word': 'Chọn từ còn thiếu', 'Listen to the sentence': 'Nghe câu', 'Grammar tip': 'Mẹo ngữ pháp', 'Examples:': 'Ví dụ:',
    'Not enough sentences for this practice yet.': 'Chưa đủ câu cho dạng luyện tập này.', 'Arrange the words to form a correct sentence': 'Sắp xếp các từ thành câu đúng', 'Word Bank': 'Kho từ', 'Sentence pattern': 'Cấu trúc câu',
    'Drag the words here, or tap them.': 'Kéo từ vào đây, hoặc chạm vào từ.', 'Find and correct the grammar mistake': 'Tìm và sửa lỗi ngữ pháp', 'Edit sentence': 'Sửa câu', 'Hint': 'Gợi ý', 'Grammar Rule': 'Quy tắc ngữ pháp', 'Pattern': 'Mẫu câu', 'Example': 'Ví dụ',
    'Check sentence': 'Kiểm tra câu', 'Remove': 'Bỏ', 'does not belong in this sentence.': 'không thuộc câu này.', 'The correct sentence is': 'Câu đúng là', 'Word order:': 'Trật tự từ:',
    'Tap × to remove a word, drag the words to reorder them.': 'Chạm × để bỏ từ, kéo các từ để đổi thứ tự.', 'Nothing left. Press Clear to start again.': 'Không còn từ nào. Bấm Xoá để làm lại.',
    'Translate the sentence into Chinese.': 'Dịch câu sang tiếng Trung.', 'Your translation': 'Bản dịch của bạn', 'Type': 'Gõ', 'Word tiles': 'Ghép thẻ từ', 'Check translation': 'Kiểm tra bản dịch',
    'Grammar focus': 'Trọng điểm ngữ pháp', 'Type the Chinese sentence here': 'Gõ câu tiếng Trung vào đây', 'Write your translation first.': 'Hãy viết bản dịch trước.',
    'Choose the correct grammar structure': 'Chọn cấu trúc ngữ pháp đúng', 'Grammar rule': 'Quy tắc ngữ pháp', 'Explanation': 'Giải thích', 'Next question 下一题': 'Câu tiếp theo 下一题',
    'Complete the dialogue': 'Hoàn thành hội thoại', 'Conversation tip': 'Mẹo hội thoại', 'Dialogue context': 'Bối cảnh hội thoại', 'Answer the question to see the tip.': 'Trả lời để xem mẹo hội thoại.',
    'Train your ears to understand real Chinese.': 'Luyện tai để nghe hiểu tiếng Trung thực tế.', 'Listening Practice': 'Luyện nghe', 'Start Listening': 'Bắt đầu nghe',
    'Listen & Choose': 'Nghe và chọn', 'Listen to the audio and choose the correct answer.': 'Nghe âm thanh và chọn đáp án đúng.', 'Listen & Match': 'Nghe và ghép',
    'Listen to the audio and match with the correct word.': 'Nghe âm thanh và ghép với từ đúng.', 'Tone Recognition': 'Nhận biết thanh điệu', 'Listen and identify the correct tone.': 'Nghe và nhận ra thanh điệu đúng.',
    'Listen & Type': 'Nghe và gõ', 'Listen to the audio and type what you hear.': 'Nghe âm thanh và gõ lại điều bạn nghe.', 'Dialogue Listening': 'Nghe hội thoại',
    'Listen to a short dialogue and understand the main idea.': 'Nghe một đoạn hội thoại ngắn và hiểu ý chính.', 'True or False': 'Đúng hay sai',
    'Listen to the audio and decide whether the statement is true or false.': 'Nghe âm thanh và quyết định câu nói đúng hay sai.', 'Not enough words or sentences in this lesson yet.': 'Bài này chưa đủ từ hoặc câu.',
    'Lesson audio': 'Âm thanh bài học', 'Sentence:': 'Câu:', 'Dialogue': 'Hội thoại', "Voice: your browser's Chinese voice.": 'Giọng đọc: giọng tiếng Trung của trình duyệt.',
    'Listening review': 'Ôn luyện nghe', 'clips need review': 'đoạn nghe cần ôn', 'clip needs review': 'đoạn nghe cần ôn', 'Which word do you hear?': 'Bạn nghe thấy từ nào?', 'What does the word mean?': 'Từ này có nghĩa là gì?',
    'Which sentence do you hear?': 'Bạn nghe thấy câu nào?', 'What does the sentence mean?': 'Câu này có nghĩa là gì?', 'Listen to the audio': 'Nghe âm thanh', 'pts': 'điểm', 'Check answer': 'Kiểm tra đáp án',
    'Exercise progress': 'Tiến độ bài tập', 'Not enough audio exercises for this practice yet.': 'Chưa đủ bài nghe cho dạng này.',
    'Listen and choose the correct word': 'Nghe và chọn từ đúng', 'Listen and choose the correct sentence': 'Nghe và chọn câu đúng', 'Listen and choose the correct meaning': 'Nghe và chọn nghĩa đúng',
    'Listen and match each audio with its word': 'Nghe và ghép mỗi âm thanh với từ của nó', 'Listen carefully before answering.': 'Hãy nghe kỹ trước khi trả lời.', 'Lesson progress': 'Tiến độ bài học', 'How to play': 'Cách chơi',
    'Points:': 'Điểm:', 'Click the play button to listen to the audio.': 'Bấm nút phát để nghe âm thanh.', 'Choose the correct answer from A, B, C or D.': 'Chọn đáp án đúng trong A, B, C hoặc D.',
    'Click “Check answer” to submit.': 'Bấm “Kiểm tra đáp án” để nộp bài.', 'Click an audio to hear it and select it.': 'Bấm một âm thanh để nghe và chọn nó.', 'Then click the Chinese word that matches it.': 'Rồi bấm chữ Hán khớp với nó.',
    'Click “Check matches” to submit.': 'Bấm “Kiểm tra ghép cặp” để nộp bài.', 'Click an audio, then click the word it says.': 'Bấm một âm thanh, rồi bấm từ mà nó đọc.', 'Check matches': 'Kiểm tra ghép cặp', 'Reset pairs': 'Đặt lại',
    'All matched!': 'Ghép đúng hết!', 'Audio': 'Âm thanh', 'Matched pairs': 'Cặp đã ghép',
    'Which tone do you hear?': 'Bạn nghe thấy thanh điệu nào?', 'Four tones': 'Bốn thanh điệu', '1st Tone': 'Thanh 1', '2nd Tone': 'Thanh 2', '3rd Tone': 'Thanh 3', '4th Tone': 'Thanh 4',
    'Listen and type what you hear': 'Nghe và gõ lại điều bạn nghe', 'Typing tips': 'Mẹo nghe chép', 'Listen carefully': 'Nghe kỹ', 'Play the audio and focus on what you hear.': 'Phát âm thanh và tập trung vào điều bạn nghe.',
    'Type the Chinese characters': 'Gõ chữ Hán', 'Use Pinyin input or choose characters from the list.': 'Dùng bộ gõ Pinyin hoặc chọn chữ trong danh sách.', 'Check and confirm': 'Kiểm tra và xác nhận',
    'Review the characters you typed, then click “Check answer”.': 'Xem lại các chữ đã gõ rồi bấm “Kiểm tra đáp án”.', 'Type what you hear first.': 'Hãy gõ điều bạn nghe trước.',
    'Listen and decide if the statement is true': 'Nghe và quyết định câu có đúng không', 'Quick listening': 'Nghe nhanh', 'Statement': 'Câu nói', 'True': 'Đúng', 'False': 'Sai',
    'Listen to the audio.': 'Nghe âm thanh.', 'Understand the statement.': 'Hiểu câu nói.', 'Choose True or False.': 'Chọn Đúng hoặc Sai.', 'Listen to the dialogue and answer': 'Nghe hội thoại và trả lời',
    'Who says this sentence?': 'Ai nói câu này?', 'Which sentence is in the dialogue?': 'Câu nào có trong hội thoại?', 'Listen first, answer next.': 'Nghe trước, trả lời sau.', 'Pairs matched': 'Cặp đã ghép',
    'Hint': 'Gợi ý', 'Reset': 'Đặt lại', 'Click ▶ to listen, click an audio row, then click its word.': 'Bấm ▶ để nghe, chọn một dòng âm thanh, rồi bấm từ của nó.',
    'Great!': 'Tuyệt!', 'matched!': 'đã ghép!', 'pair': 'cặp', 'pairs': 'cặp', 'Match each sound with its word.': 'Ghép mỗi âm thanh với từ của nó.',
    'Read Chinese with confidence, one sentence at a time.': 'Đọc tiếng Trung tự tin, từng câu một.', 'Reading Practice': 'Luyện đọc', 'Understand words, sentences and short stories.': 'Hiểu từ, câu và đoạn văn ngắn.', 'Start Reading': 'Bắt đầu đọc',
    'Read & Choose': 'Đọc và chọn', 'Read the sentence and choose the correct answer.': 'Đọc câu và chọn đáp án đúng.', 'Sentence Match': 'Ghép câu', 'Match Chinese sentences to their meanings.': 'Ghép câu tiếng Trung với nghĩa của câu.',
    'Fill in the missing word of the sentence.': 'Điền từ còn thiếu của câu.', 'Sentence Order': 'Sắp xếp câu', 'Passage Reading': 'Đọc đoạn văn', 'Read a short dialogue and answer the question.': 'Đọc đoạn hội thoại ngắn và trả lời câu hỏi.',
    'Read the passage and decide if the statement is true.': 'Đọc đoạn văn và quyết định câu nói đúng hay sai.', 'Not enough sentences in this lesson yet.': 'Bài này chưa đủ câu.', 'Reading passage': 'Đoạn văn', 'Read passage': 'Đọc đoạn văn',
    'Your Progress': 'Tiến độ của bạn', 'Reading review': 'Ôn luyện đọc', 'questions to review': 'câu cần ôn', 'question to review': 'câu cần ôn', 'Lesson progress': 'Tiến độ bài học', 'Reading tip': 'Mẹo đọc',
    'What does the sentence mean?': 'Câu này có nghĩa là gì?', 'Match Chinese sentences to their meanings': 'Ghép câu tiếng Trung với nghĩa', 'Choose the missing word': 'Chọn từ còn thiếu', 'Read the passage and answer': 'Đọc đoạn văn và trả lời',
    'Decide whether the statement is true': 'Quyết định câu có đúng không', 'Which sentence is in the passage?': 'Câu nào có trong đoạn văn?', 'Reading progress': 'Tiến độ đọc', 'Correct! 回答正确': 'Chính xác! 回答正确',
    'This sentence is in the passage.': 'Câu này có trong đoạn văn.', 'This sentence is not in the passage.': 'Câu này không có trong đoạn văn.', 'Tap a character to explore.': 'Chạm vào một chữ để tìm hiểu.', 'Click a sentence, then click its meaning.': 'Bấm một câu, rồi bấm nghĩa của nó.',
    'Look at the words around the blank.': 'Hãy nhìn các từ quanh chỗ trống.', 'Drag or tap the words in the right order.': 'Kéo hoặc chạm các từ theo đúng thứ tự.', 'Read the whole passage before you answer.': 'Đọc cả đoạn trước khi trả lời.',
    'Check the statement against the passage.': 'Đối chiếu câu nói với đoạn văn.', 'Not enough reading exercises for this practice yet.': 'Chưa đủ bài đọc cho dạng này.', 'Statement': 'Câu nói', 'Clear': 'Xoá',
    'Speak Chinese confidently, one phrase at a time.': 'Tự tin nói tiếng Trung, từng cụm một.', 'Speaking Practice': 'Luyện nói', 'Listen, repeat and improve your pronunciation.': 'Nghe, nhắc lại và cải thiện phát âm.', 'Start Speaking': 'Bắt đầu nói',
    'Listen & Repeat': 'Nghe và nhắc lại', 'Listen and say the word or sentence.': 'Nghe và nói lại từ hoặc câu.', 'Pronunciation Check': 'Kiểm tra phát âm', 'Record and get feedback on your pronunciation.': 'Ghi âm và nhận nhận xét về phát âm.',
    'Speaking Call': 'Cuộc gọi hội thoại', 'Practise a real conversation with your AI tutor.': 'Luyện hội thoại thật với gia sư AI của bạn.', 'Read Aloud': 'Đọc to', 'Read the Chinese sentence aloud.': 'Đọc to câu tiếng Trung.',
    'Dialogue Roleplay': 'Nhập vai hội thoại', 'Play your part in the conversation.': 'Đóng vai của bạn trong cuộc hội thoại.', 'Picture Speaking': 'Nhìn tranh nói', 'Look at the picture and say a sentence.': 'Nhìn tranh và nói một câu.',
    'Not enough material in this lesson yet.': 'Bài này chưa đủ nội dung.', 'Speaking warm-up': 'Khởi động nói', 'Listen': 'Nghe', 'Pronunciation progress': 'Tiến độ phát âm', 'Speaking review': 'Ôn luyện nói', 'phrases to improve': 'cụm cần cải thiện', 'phrase to improve': 'cụm cần cải thiện',
    'Practice again': 'Luyện lại', 'Task: Listen first, then repeat': 'Nhiệm vụ: nghe trước, rồi nhắc lại', 'Read the sentence aloud': 'Đọc to câu này', 'Say the sentence, then get your score': 'Nói câu này rồi xem điểm', 'Tap to record': 'Chạm để ghi âm',
    'Recording… tap to stop': 'Đang ghi âm… chạm để dừng', 'Analyzing your voice…': 'Đang phân tích giọng nói…', 'Attempt': 'Lần', 'Your recording': 'Bản ghi của bạn', 'Pronunciation': 'Phát âm', 'Fluency': 'Độ trôi chảy', 'Completeness': 'Độ đầy đủ', 'Tones': 'Thanh điệu',
    'Score': 'Điểm', 'Recognized': 'Nhận dạng', 'Try again': 'Thử lại', 'Need more practice': 'Cần luyện thêm', 'I said it well': 'Tôi nói tốt', 'Clear and natural!': 'Rõ ràng và tự nhiên!', 'Great tone!': 'Thanh điệu rất chuẩn!',
    'Say the tone of': 'Hãy nói thanh điệu của', 'Record tone': 'Ghi âm thanh điệu', 'Pitch contour': 'Đường cao độ', 'Purple: your pitch': 'Tím: giọng của bạn', 'Grey: target': 'Xám: mục tiêu', 'High': 'Cao', 'Low': 'Thấp',
    'Your turn': 'Đến lượt bạn', 'Reply to:': 'Trả lời:', 'Record your reply': 'Ghi âm câu trả lời', 'Hint': 'Gợi ý', 'What do you see?': 'Bạn thấy gì?', 'Target model': 'Câu mẫu', 'Look at the picture and say a sentence': 'Nhìn tranh và nói một câu',
    'Play your part in the conversation': 'Đóng vai của bạn trong hội thoại', 'passed': 'đạt', 'Average score': 'Điểm trung bình', 'Your scores': 'Điểm của bạn', 'Not enough phrases for this practice yet.': 'Chưa đủ cụm từ cho dạng này.',
    'This browser has no speech recognition, so there is no automatic score.': 'Trình duyệt này không có nhận dạng giọng nói nên không có điểm tự động.', '1st Tone': 'Thanh 1', '2nd Tone': 'Thanh 2', '3rd Tone': 'Thanh 3', '4th Tone': 'Thanh 4',
    'HSK Mock Exam': 'Thi thử HSK', 'Get exam-ready with realistic practice tests.': 'Sẵn sàng thi với các đề luyện sát thực tế.', 'Ready for your': 'Sẵn sàng cho kỳ thi', 'Practice under exam-like conditions.': 'Luyện tập trong điều kiện giống thi thật.', 'Start Mock Exam': 'Bắt đầu thi thử', 'HSK Level': 'Cấp độ HSK', 'Exam Version': 'Phiên bản đề', 'Test set': 'Bộ đề', 'Choose a mock test': 'Chọn đề thi thử', 'Choose exam mode': 'Chọn chế độ thi', 'Full mock test for comprehensive practice.': 'Đề thi thử đầy đủ để luyện tập tổng hợp.', 'Locked': 'Đã khóa', 'Complete the previous test to unlock.': 'Hoàn thành đề trước để mở khóa.', 'Last score': 'Điểm lần trước', 'Not started': 'Chưa làm', 'Full Mock Exam': 'Thi thử đầy đủ', 'Recommended': 'Đề xuất', 'Take a complete, timed mock exam under exam-like conditions.': 'Làm một đề thi thử hoàn chỉnh, có tính giờ, như thi thật.', 'questions': 'câu', 'min.': 'phút.', 'Section Practice': 'Luyện theo kỹ năng', 'Practice a specific section (listening or reading) to strengthen your skills.': 'Luyện riêng một phần (nghe hoặc đọc) để củng cố kỹ năng.', 'Exam rules': 'Quy tắc thi', 'Timed test': 'Làm bài có giờ', 'minutes.': 'phút.', 'Auto-submit': 'Tự động nộp bài', 'when time is up.': 'khi hết giờ.', 'Score & Review': 'Điểm và xem lại', 'after the test.': 'sau khi thi.', 'Your Exam Readiness': 'Mức sẵn sàng thi', 'No attempts yet. Take a mock test to see your readiness.': 'Chưa có lần thi nào. Hãy làm một đề thi thử để xem mức sẵn sàng.', 'Practice trend': 'Xu hướng luyện tập', 'Take at least 2 tests to see your trend.': 'Hãy làm ít nhất 2 bài để xem xu hướng.', 'Recent attempts': 'Các lần thi gần đây', 'View all': 'Xem tất cả', 'Quick Tips': 'Mẹo nhanh', 'Check your audio before starting. Answers are saved automatically.': 'Kiểm tra âm thanh trước khi bắt đầu. Câu trả lời được lưu tự động.', 'Questions, size and time are set by this app, not the official HSK exam.': 'Câu hỏi, số câu và thời gian do ứng dụng đặt, không phải đề HSK chính thức.', 'Before you start': 'Trước khi bắt đầu', 'Check the rules and your audio, then enter the exam.': 'Xem quy tắc và kiểm tra âm thanh rồi vào thi.', 'Test audio': 'Thử âm thanh', 'Enter exam': 'Vào thi', 'Back': 'Quay lại', 'Time': 'Thời gian', 'Skill': 'Kỹ năng', 'Practice listening comprehension.': 'Luyện nghe hiểu.', 'Practice reading comprehension and short passages.': 'Luyện đọc hiểu và đoạn văn ngắn.', 'Practice mode': 'Chế độ luyện tập', 'Learn at your pace': 'Học theo nhịp của bạn', 'No time limit, instant feedback and explanations.': 'Không giới hạn thời gian, có phản hồi và giải thích ngay.', 'Timed challenge': 'Thử thách tính giờ', 'seconds per question, report at the end.': 'giây mỗi câu, có báo cáo ở cuối.', 'Question count': 'Số câu hỏi', 'Remaining': 'Còn lại', 'No time limit': 'Không giới hạn thời gian', 'Exit Test': 'Thoát bài thi', 'Mark for Review': 'Đánh dấu xem lại', 'Question Navigator': 'Điều hướng câu hỏi', 'Answered': 'Đã làm', 'Current': 'Câu hiện tại', 'Unattempted': 'Chưa làm', 'Marked': 'Đã đánh dấu', 'Submit Exam': 'Nộp bài', 'Review your answers, understand your mistakes.': 'Xem lại câu trả lời, hiểu lỗi sai.', 'Back to Exams': 'Về danh sách đề', 'Question Review': 'Xem lại từng câu', 'All': 'Tất cả', 'Wrong': 'Sai', 'Skipped': 'Bỏ qua', 'Your answer': 'Đáp án của bạn', 'Correct answer': 'Đáp án đúng', 'Practice incorrect answers': 'Luyện lại câu sai', 'Review your mock exam history and see how you improve.': 'Xem lịch sử thi thử và theo dõi tiến bộ của bạn.', 'Test Set': 'Bộ đề', 'Date': 'Ngày', 'View report': 'Xem báo cáo', 'No attempts yet.': 'Chưa có lần thi nào.', 'Best score': 'Điểm cao nhất', 'Average': 'Trung bình', 'Time is up. The exam was submitted.': 'Hết giờ. Bài thi đã được nộp.', 'Leave the exam? Your answers will be lost.': 'Thoát bài thi? Câu trả lời sẽ bị mất.', 'Practice one skill': 'Luyện một kỹ năng',
    'Next': 'Câu sau', 'Correct': 'Đúng', 'Completed': 'Đã hoàn thành', 'Recent Attempts': 'Các lần thi gần đây', 'Mock Test': 'Đề thi thử', '(audio is read by your browser\'s Chinese voice).': '(âm thanh do giọng tiếng Trung của trình duyệt đọc).', 'The exam is submitted automatically at 00:00.': 'Bài thi tự động nộp khi đồng hồ về 00:00.', 'You can move between questions, mark them for review and submit at any time.': 'Bạn có thể chuyển giữa các câu, đánh dấu xem lại và nộp bài bất cứ lúc nào.', 'Size and time are set by this app, not the official HSK format.': 'Số câu và thời gian do ứng dụng đặt, không theo cấu trúc HSK chính thức.', 'Practice a specific skill to strengthen your Chinese.': 'Luyện một kỹ năng cụ thể để củng cố tiếng Trung.', 'Start Listening Practice': 'Bắt đầu luyện nghe', 'Start Reading Practice': 'Bắt đầu luyện đọc', 'exam?': 'không?', 'Mock test': 'Đề thi thử',
    'All levels': 'Tất cả cấp độ', 'All Lessons': 'Tất cả bài', 'All Words': 'Tất cả từ', 'Learning': 'Đang học', 'Review': 'Ôn lại', 'Saved': 'Đã lưu', 'Save': 'Lưu', 'Your Word Collection': 'Bộ từ của bạn',
    'View all words': 'Xem tất cả từ vựng', 'Practice Vocabulary': 'Luyện từ vựng', 'Vocabulary Progress': 'Tiến độ từ vựng', 'Learned': 'Đã học', 'To review': 'Cần ôn', 'Daily Review': 'Ôn tập hằng ngày', 'Review Now': 'Ôn ngay',
    'Study Tip': 'Mẹo học', 'Search words, pinyin or meaning…': 'Tìm từ, pinyin hoặc nghĩa…', 'Continue Learning': 'Tiếp tục học', 'Build your Chinese vocabulary': 'Xây dựng vốn từ tiếng Trung', 'Learn, explore and remember Chinese words.': 'Học, khám phá và ghi nhớ từ vựng tiếng Trung.',
    'Based on your Practice results in this browser.': 'Dựa trên kết quả luyện tập của bạn trong trình duyệt này.', 'Use spaced repetition to remember words more effectively.': 'Dùng phương pháp lặp lại ngắt quãng để nhớ từ hiệu quả hơn.',
    'words due today': 'từ cần ôn hôm nay', 'word due today': 'từ cần ôn hôm nay', 'No words match.': 'Không có từ nào phù hợp.', 'Previous word': 'Từ trước', 'Next word': 'Từ sau', 'Slow': 'Chậm', 'Writing': 'Viết chữ', 'Animate': 'Xem nét', 'Trace it': 'Tự viết',
    'Character analysis': 'Phân tích chữ', 'Radicals': 'Bộ thủ', 'Example': 'Ví dụ', 'Practice this word': 'Luyện từ này', 'Loading…': 'Đang tải…', 'Stroke data needs Internet.': 'Dữ liệu nét cần có Internet.',
    'No example sentence for this word in the textbook data.': 'Giáo trình chưa có câu ví dụ cho từ này.', 'This word has no radical from the 60 radicals of the notes.': 'Từ này không có bộ nào trong 60 bộ của ghi chú.', 'Meaning': 'Ý nghĩa', 'Position': 'Vị trí', 'Origin': 'Nguồn gốc',
    'practice modes': 'dạng luyện tập',
    'Characters, pinyin, look-alikes': 'Chữ Hán, pinyin, chữ giống nhau', 'Sentence patterns': 'Mẫu câu', 'Listen and choose': 'Nghe và chọn',
    'Read dialogues and answer': 'Đọc hội thoại và trả lời', 'Translate': 'Dịch', 'HSK 1 translation by topic': 'Luyện dịch HSK 1 theo chủ đề', 'Coming soon': 'Sắp ra mắt', 'Smart Review': 'Ôn thông minh', 'items due': 'mục cần ôn', 'item due': 'mục cần ôn',
    'Words you answered wrong and have not got right yet.': 'Những từ bạn đã sai và chưa làm đúng lại.', 'Review now': 'Ôn ngay', 'HSK Exam': 'Thi thử HSK', 'Exam mode': 'Chế độ thi',
    'Simulate the real HSK exam and check your level.': 'Mô phỏng kỳ thi HSK thật và kiểm tra trình độ.', 'Practice test': 'Làm bài thi thử', 'Weekly progress': 'Tiến độ tuần',
    'No practice recorded this week yet.': 'Tuần này chưa có lượt luyện nào.', 'Accuracy % per day.': 'Tỉ lệ đúng mỗi ngày.',
    'Mon': 'T2', 'Tue': 'T3', 'Wed': 'T4', 'Thu': 'T5', 'Fri': 'T6', 'Sat': 'T7', 'Sun': 'CN',
  };

  // ---- patterns with numbers ----
  const PATTERNS = [
    [/\bYou have mastered (\d+) of (\d+) words in this lesson\. \(Mastered = answered correctly and not missed since\.\)/g, 'Bạn đã thuộc $1 trong $2 từ của bài này. (Đã thuộc = trả lời đúng và chưa sai lại.)'],
    [/\bA word leaves this list after (\d+) correct answers in a row\./g, 'Một từ rời khỏi danh sách này sau khi bạn trả lời đúng $1 lần liên tiếp.'],
    [/\b(\d+) character\(s\) still to review\./g, '$1 chữ còn cần ôn.'], [/\b(\d+) characters?\b/g, '$1 chữ'],
    [/\bAudio played (\d+) times?\b/g, 'Đã nghe $1 lần'], [/\b(\d+) clip\(s\) still to review\./g, '$1 đoạn nghe còn cần ôn.'], [/\b(\d+) audio exercises\b/g, '$1 bài nghe'], [/\b(\d+) sentence\(s\) still to review\./g, '$1 câu còn cần ôn.'], [/\b(\d+) grammar points?\b/g, '$1 điểm ngữ pháp'], [/\bStroke (\d+) of (\d+)\b/g, 'Nét $1/$2'], [/\bof (\d+)\b/g, 'trên $1'], [/\b(\d+) words?\b/g, '$1 từ'], [/\bLesson (\d+)\b/g, 'Bài $1'],
  ];

  const keys = Object.keys(PHRASES).sort((a, b) => b.length - a.length);
  const forms = (k) => [...new Set([esc(k), k])]; // the HTML may hold a raw "&" or "&amp;"
  const MAP = {}; keys.forEach((k) => forms(k).forEach((f) => { MAP[f] = PHRASES[k]; }));
  const BIG = new RegExp(keys.flatMap((k) => forms(k)).map((f) => `(?<![A-Za-z])${reEsc(f)}(?![A-Za-z])`).join('|'), 'g');
  // Only translate lower-case "meaning"/"sound" when they stand alone as a word node (the <u>meaning</u> pieces of a formation tip).
  const seg = (t) => {
    if (!/[A-Za-z]/.test(t)) return t;
    let out = t;
    PATTERNS.forEach(([re, to]) => { out = out.replace(re, to); });
    out = out.replace(BIG, (m) => MAP[m] || m);
    if (/^\s*meaning\s*$/.test(out)) out = out.replace('meaning', 'nghĩa');
    else if (/^\s*sound\s*$/.test(out)) out = out.replace('sound', 'âm');
    return out;
  };

  function loc(html) {
    const App = window.App;
    if (!App || App.lang !== 'VI') return html;
    return String(html).replace(/(<[^>]*>)|([^<]+)/g, (m, tag, text) => (tag
      ? tag.replace(/\b(aria-label|title|alt|placeholder)="([^"]*)"/g, (a, n, v) => `${n}="${seg(v)}"`)
      : seg(text)));
  }
  window.PracticeI18n = { loc };
})();
