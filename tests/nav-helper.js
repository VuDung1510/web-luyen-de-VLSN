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
module.exports = { navClick };
