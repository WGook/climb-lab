# 대시보드 시각 에셋

| 파일 | 제작 방식과 용도 |
| --- | --- |
| public/media/climb-hero.webp | OpenAI 내장 ImageGen으로 생성한 암벽 등반 사진풍 배경. 실제 선수의 운동 기록을 나타내지 않는다. |
| public/media/{tgu,oneswing,bottom,halo}-study.webp | 자체 생성한 정적 3D 해부학풍 운동 삽화. 제작된 4분할 이미지에서 운동별로 잘라 WebP로 최적화했다. |
| public/media/*-card.webp | 목록에서 전신을 보기 쉽게 좌우 배경을 연장한 위의 삽화. 개별 동작을 검증하는 자료로 사용하지 않는다. |
| public/icons/ | 프로젝트에서 만든 로고·등고선 패턴·PWA 아이콘. |
| public/fonts/barlow-semi-bold.ttf | Barlow Semi Condensed Bold, 라틴 글리프 서브셋. 원 라이선스는 public/fonts/OFL-Barlow.txt에 있다. 한국어는 기기의 시스템 폰트를 쓴다. |

등반 이미지 생성 지시는 회색 화강암 오버행 오른쪽에서 주황색 티셔츠를 입고 등반하는 한 명의 클라이머, 왼쪽 어두운 여백, 자연광, 상표와 텍스트가 없는 가로 스포츠 사진이었다. 삽화에는 회색 인체, 짙은 회색 쇼츠·기구, 적갈색 근육 강조, 회색 스튜디오 배경, 서로 다른 네 가지 운동 자세를 지정했다. 사용자 제공 참고 프레임의 픽셀은 사용하지 않았다.

서체의 원본과 라이선스는 [Google Fonts의 Barlow Semi Condensed 디렉터리](https://github.com/google/fonts/tree/main/ofl/barlowsemicondensed)에서 확인할 수 있다. 운동 영상 리그의 출처·라이선스는 브라우저용 src/media.js의 각 영상 항목에도 기록돼 있다.
