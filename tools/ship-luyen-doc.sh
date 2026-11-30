#!/bin/bash
# Kiểm tra bài Luyện Reading, cập nhật mục lục, commit + push. Dùng: tools/ship-luyen-doc.sh "Bộ 10 Đề 3"
cd "$(dirname "$0")/.." || exit 1
python3 tools/check-luyen-doc.py | grep -E "LỖI|NGẮN|KHÔNG|thiếu|lạ|≠|sai" ; python3 tools/check-luyen-doc.py >/dev/null || { echo "CÒN LỖI, chưa đưa lên"; exit 1; }
python3 tools/build-luyen-doc-index.py && python3 tools/build-luyen-doc-tests.py
git add luyen-doc tools && git commit -qm "Luyện Reading: $1

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_016wXb6cbLNr9GWppAqaXJZm" && git fetch -q origin main && git rebase -q origin/main && git -c push.negotiate=true push -q origin HEAD:main && git log --oneline -1
