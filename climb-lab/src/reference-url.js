export function normalizeReferenceUrl(input) {
  const value = input.trim();
  if (!value) return '';
  if (value.length > 4096 || !/^https?:\/\//i.test(value) || /[\s\\]/.test(value)) {
    throw new Error('http:// 또는 https://로 시작하는 영상 주소를 입력하세요.');
  }
  let url;
  try { url = new URL(value); } catch { throw new Error('영상 주소를 확인하세요.'); }
  if (!url.hostname || url.username || url.password || url.href.length > 4096) {
    throw new Error('로그인 정보가 포함되지 않은 영상 주소를 입력하세요.');
  }
  return url.href;
}
