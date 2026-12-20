# 강의노트 아틀라스

과목을 고르고 스크롤하면 덱이 하나씩 펼쳐지는 강의노트 사이트입니다.

- 사이트: https://yrlami.github.io/lecture-atlas/
- `data/courses.json` 과목·덱 정보, `props.js` 모형 정의, `extra.js`·`extra1~3.js` 덱별 모형·설명·이름표 묶음(덱마다 모형이 하나씩 다름), `solid.js` 모형을 곡면 입체로 만드는 코드, `notes.js` 덱별 그림 설명과 부품 이름표, `anchor.js` 이름표를 모형 표면에 붙이는 코드, `world.js` 3D 장면, `app.js` 화면, `config.js` PDF 위치
- PDF: [lecture-atlas-pdf](https://github.com/yrlami/lecture-atlas-pdf)의 과목별 Releases
- 3D: [three.js](https://threejs.org/) 0.180 (MIT, `vendor/LICENSE`)
- JS나 CSS를 고치면 `index.html`과 각 import 뒤의 `?v=` 숫자를 함께 올립니다(옛 파일과 섞이지 않게).

## 모형 다듬기

`fine.js`가 `fine_a.js`~`fine_j.js`(과목 묶음별)를 읽어 기존 모형 위에 세부를 덧붙이거나 새로 만든 모형으로 바꿉니다. 공용 부품은 `finekit.js`에 있습니다.
