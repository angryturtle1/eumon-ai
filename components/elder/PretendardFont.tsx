// Pretendard 글꼴 (공식 배포본, jsdelivr). 필요한 글자만 나눠 받는 dynamic subset.
// React가 <head>로 올리고 같은 주소는 한 번만 넣는다. 못 받으면 시스템 글꼴로 보인다.
const HREF = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css'

export function PretendardFont() {
  return <link rel="stylesheet" href={HREF} precedence="default" crossOrigin="anonymous" />
}
