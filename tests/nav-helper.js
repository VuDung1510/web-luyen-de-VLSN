// Bấm một mục menu trong kiểm thử giao diện. Từ 09/12/2026 menu ở điện thoại (và cửa sổ máy tính quá hẹp) thu vào nút ☰
// (#navToggle): mục menu không hiện cho tới khi mở nút. Hàm này mở nút ☰ khi cần rồi bấm mục.
async function navClick(page, sel, opts) {
  const t = await page.$('#navToggle');
  if (t && await t.isVisible() && !(await page.isVisible(sel))) {
    await t.click();
    await page.waitForSelector(sel, { state: 'visible', timeout: 5000 });
  }
  return page.click(sel, opts);
}
// Pha 20: Đổi PIN / Đăng xuất nằm trong khung mở từ nút tên (#btnUser) ở góc phải.
async function moTaiKhoan(page) {
  if (!(await page.isVisible('#userMenu'))) await page.click('#btnUser');
  await page.waitForSelector('#btnLogout', { state: 'visible', timeout: 5000 });
}
// Pha 20: đề ở trang chủ là ô chính (đề chưa làm, đóng sớm nhất) hoặc một hàng (.exam-row). Mở màn vào đề của đề có tên cho trước.
async function moDe(page, ten) {
  await page.waitForSelector('#homeMain');
  await page.locator('.exam-card, a.exam-row').filter({ hasText: ten }).first().waitFor({ timeout: 10000 });
  const o = page.locator('.exam-card').filter({ hasText: ten });
  if (await o.count()) await o.first().locator('a[href^="#/lam-bai/"]').click();
  else await page.locator('a.exam-row[href^="#/lam-bai/"]').filter({ hasText: ten }).first().click();
}
module.exports = { navClick, moTaiKhoan, moDe };
