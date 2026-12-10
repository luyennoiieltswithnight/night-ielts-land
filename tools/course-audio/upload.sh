#!/usr/bin/env bash
# Đẩy MP3 lên Release course-audio từng file một (chậm rãi để không bị GitHub chặn vì gửi quá dồn dập).
set -u
REL=course-audio
shopt -s globstar nullglob
files=("$1"/**/*.mp3)
echo "Có ${#files[@]} file"
[ ${#files[@]} -eq 0 ] && exit 0
gh release view $REL >/dev/null 2>&1 || gh release create $REL --title "Audio khoá học" --notes "Audio tạo sẵn cho các khoá học (tự động)." --latest=false
have=$(gh api --paginate "repos/$GITHUB_REPOSITORY/releases/tags/$REL" --jq '.assets[].name' 2>/dev/null; gh release view $REL --json assets --jq '.assets[].name')
fail=0
for f in "${files[@]}"; do
  b=$(basename "$f"); pre="${b%.*.mp3}"
  if grep -qx "$b" <<<"$have"; then continue; fi
  for o in $(grep "^$pre\." <<<"$have"); do [ "$o" != "$b" ] && gh release delete-asset $REL "$o" -y >/dev/null 2>&1; done
  ok=0
  for try in 1 2 3 4 5 6; do
    if gh release upload $REL "$f" --clobber >/dev/null 2>&1; then ok=1; break; fi
    echo "  thử lại $b sau $((try*60))s"; sleep $((try*60))
  done
  [ $ok = 1 ] && echo "đã đăng $b" || { echo "KHÔNG đăng được $b"; fail=1; }
  sleep 3
done
exit $fail
