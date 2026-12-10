/* Cách tạo khoá file audio — PHẢI giống hệt course-audio.js (trình duyệt) và app.py (Space). */
function clean(t) {
  return String(t || '').replace(/<[^>]+>/g, ' ').replace(/\*+/g, '').replace(/\s*[|·•]\s*/g, ', ').replace(/[()‿↗↘_]/g, ' ').replace(/\s+/g, ' ').trim();
}
function norm(t) {
  return clean(t).toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
module.exports = { clean, norm };
