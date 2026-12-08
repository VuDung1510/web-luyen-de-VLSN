// Phiên bản máy chủ hiện hành, đọc thẳng từ apps-script/Code.gs.
// Các bài kiểm thử dùng hằng này thay vì gõ cứng số phiên bản, để mỗi lần nâng APP_VERSION
// chỉ phải sửa một chỗ: phép thử TC-6.1 trong tests/pha6.test.js (khẳng định số mới).
const fs = require('fs');
const path = require('path');
const m = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8').match(/^var APP_VERSION = '([^']+)';/m);
if (!m) throw new Error('Không tìm thấy APP_VERSION trong apps-script/Code.gs');
module.exports = { APP_VERSION: m[1] };
