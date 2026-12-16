#!/bin/bash
# Hook SessionStart: cho mỗi phiên Claude biết tiến độ MỚI NHẤT của dự án trước khi làm.
# - git fetch, báo nhánh đang chậm/nhanh bao nhiêu so với GitHub và main
# - tự kéo nhanh (fast-forward) nhánh hiện tại nếu chỉ bị chậm và cây làm việc sạch
# - PR đang mở / mới gộp, các nhánh claude/* vừa có người đẩy (phiên khác đang làm)
# - in docs/TRANG-THAI.md bản mới nhất trên mọi nhánh
# Chữ in ra được đưa vào ngữ cảnh của phiên. Hook không bao giờ làm hỏng phiên: lỗi gì cũng thoát 0.
set -u
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

echo "=== ĐỒNG BỘ ĐẦU PHIÊN (hook .claude/hooks/dau-phien.sh, $(date -u '+%Y-%m-%d %H:%M UTC')) ==="

if ! timeout 25 git fetch origin --prune --quiet 2>/dev/null; then
  echo "⚠ Không fetch được GitHub — thông tin dưới đây có thể CŨ. Chạy lại: git fetch origin"
fi

nhanh=$(git rev-parse --abbrev-ref HEAD 2>/dev/null)
echo "Nhánh hiện tại: $nhanh @ $(git log -1 --format='%h %cs %s' 2>/dev/null)"

# So với chính nhánh này trên GitHub
if git rev-parse --verify -q "origin/$nhanh" >/dev/null; then
  read -r truoc sau < <(git rev-list --left-right --count "HEAD...origin/$nhanh")
  if [ "$sau" -gt 0 ] && [ "$truoc" -eq 0 ] && [ -z "$(git status --porcelain --untracked-files=no)" ]; then
    if git merge --ff-only -q "origin/$nhanh" 2>/dev/null; then
      echo "✔ Đã kéo nhanh $sau commit mới của origin/$nhanh (phiên khác đã đẩy lên)."
    fi
  elif [ "$sau" -gt 0 ]; then
    echo "⚠ origin/$nhanh có $sau commit mà bản này CHƯA có (bản này có $truoc commit riêng hoặc đang có sửa đổi)."
    echo "  → Trước khi làm: git pull --no-rebase origin $nhanh"
  elif [ "$truoc" -gt 0 ]; then
    echo "• Bản này có $truoc commit chưa đẩy lên origin/$nhanh."
  else
    echo "✔ Khớp với origin/$nhanh."
  fi
else
  echo "• Nhánh $nhanh chưa có trên GitHub."
fi

# So với main
if git rev-parse --verify -q origin/main >/dev/null && [ "$nhanh" != "main" ]; then
  read -r truoc sau < <(git rev-list --left-right --count "HEAD...origin/main")
  if [ "$sau" -gt 0 ]; then
    echo "⚠ origin/main có $sau commit mà nhánh này chưa có. Mới nhất:"
    git log --format='    %h %cs %s' -5 "HEAD..origin/main"
    echo "  → Bước 0 (CLAUDE.md): git merge origin/main trước khi làm tiếp."
  else
    echo "✔ Đã có đủ mọi commit của main."
  fi
  [ "$truoc" -gt 0 ] && echo "• Nhánh này có $truoc commit chưa gộp vào main."
fi

# Nhánh khác vừa có người đẩy (dấu hiệu phiên khác đang làm) — 3 ngày gần nhất, chưa gộp main
moc=$(( $(date +%s) - 3*86400 ))
khac=$(git for-each-ref --sort=-committerdate refs/remotes/origin \
  --format='%(committerdate:unix) %(refname:short) %(committerdate:short) %(subject)' |
  while read -r t ref ngay rest; do
    [ "$t" -lt "$moc" ] && break
    case "$ref" in origin/HEAD|origin/main|"origin/$nhanh") continue;; esac
    n=$(git rev-list --count "origin/main..$ref" 2>/dev/null || echo 0)
    [ "$n" -gt 0 ] && echo "    $ref ($ngay, $n commit chưa vào main): ${rest:0:80}"
  done)
if [ -n "$khac" ]; then
  echo "Nhánh khác vừa có thay đổi (có thể phiên khác đang làm — đừng đẩy lên nhánh của họ):"
  echo "$khac"
fi

# PR trên GitHub
slug=$(git remote get-url origin 2>/dev/null | sed -E 's#\.git$##; s#^.*[:/]([^/]+/[^/]+)$#\1#')
if command -v gh >/dev/null 2>&1 && [ -n "$slug" ]; then
  pr=$(timeout 15 gh api "repos/$slug/pulls?state=all&sort=updated&direction=desc&per_page=8" \
    --jq '.[] | "    #\(.number) " + (if .merged_at then "ĐÃ GỘP " + .merged_at[0:10] elif .state=="open" then "ĐANG MỞ" else "đã đóng" end) + "  \(.head.ref) → \(.base.ref): \(.title[0:70])"' 2>/dev/null)
  if [ -n "$pr" ]; then
    echo "PR cập nhật gần đây ($slug):"
    echo "$pr"
  else
    echo "• Không đọc được PR từ GitHub (gh api lỗi) — tự kiểm tra trước khi nói PR đã/chưa gộp."
  fi
fi

# Trạng thái dự án: bản docs/TRANG-THAI.md mới nhất trên mọi nhánh
f=docs/TRANG-THAI.md
tot_t=0; tot_ref=""
for ref in HEAD $(git for-each-ref --format='%(refname:short)' refs/remotes/origin); do
  [ "$ref" = origin/HEAD ] && continue
  t=$(git log -1 --format=%ct "$ref" -- "$f" 2>/dev/null)
  if [ -n "$t" ] && [ "$t" -gt "$tot_t" ]; then tot_t=$t; tot_ref=$ref; fi
done
if [ -n "$tot_ref" ]; then
  echo
  echo "=== $f — bản mới nhất, từ $tot_ref (sửa $(date -u -d "@$tot_t" '+%Y-%m-%d %H:%M UTC')) ==="
  git show "$tot_ref:$f" 2>/dev/null | head -80
  if [ "$tot_ref" != HEAD ] && ! git diff --quiet "HEAD:$f" "$tot_ref:$f" 2>/dev/null; then
    echo "⚠ Bản $f trong nhánh này cũ hơn bản trên $tot_ref."
  fi
fi
echo "=== HẾT ĐỒNG BỘ ĐẦU PHIÊN ==="
exit 0
