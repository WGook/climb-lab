import {readStore,saveMuscleTargets} from './athlete.js';
import {defaultMuscleTargets,muscleGroups,muscleRegionById,muscleRegions,muscleTargetsFor,normalizeMuscleList} from './data/muscles.js';
import {exerciseById} from './domain.js';
import {esc,icon,modal,notify} from './ui.js';

// Front silhouette (cx = 105) and Back silhouette (cx = 315) share aligned vertical proportions.
const FRONT_SILHOUETTE =
  '<ellipse class="mm-body" cx="105" cy="30" rx="15.5" ry="18.5"/>' +
  '<path class="mm-body" d="M97,46 L113,46 L115,61 C127,63 141,66 150,74 C156,82 158,96 162,118 C166,138 172,158 175,174 L179,189 C180,193 175,196 171,194 L165,186 L160,174 C154,158 148,140 144,124 C140,114 138,104 136,96 L135,114 C135,127 134,140 132,151 C135,160 137,171 136,184 C136,204 135,226 131,244 C133,254 134,268 133,286 C132,299 130,308 128,314 C131,320 136,326 135,330 L116,331 C114,327 115,320 117,313 C115,302 114,284 114,266 C114,256 115,248 116,243 C113,228 110,208 107,191 L103,191 C100,208 97,228 94,243 C95,248 96,256 96,266 C96,284 95,302 93,313 C95,320 96,327 94,331 L75,330 C74,326 79,320 82,314 C80,308 78,299 77,286 C76,268 77,254 79,244 C75,226 74,204 74,184 C73,171 75,160 78,151 C76,140 75,127 75,114 L74,96 C72,104 70,114 66,124 C62,140 56,158 50,174 L45,186 L39,194 C35,196 30,193 31,189 L35,174 C38,158 44,138 48,118 C52,96 54,82 60,74 C69,66 83,63 95,61 Z"/>';

const BACK_SILHOUETTE =
  '<ellipse class="mm-body" cx="315" cy="30" rx="15.5" ry="18.5"/>' +
  '<path class="mm-body" d="M307,46 L323,46 L325,61 C337,63 351,66 360,74 C366,82 368,96 372,118 C376,138 382,158 385,174 L389,189 C390,193 385,196 381,194 L375,186 L370,174 C364,158 358,140 354,124 C350,114 348,104 346,96 L345,114 C345,127 344,140 342,151 C345,160 347,171 346,184 C346,204 345,226 341,244 C343,254 344,268 343,286 C342,299 340,308 338,314 C341,320 346,326 345,330 L326,331 C324,327 325,320 327,313 C325,302 324,284 324,266 C324,256 325,248 326,243 C323,228 320,208 317,191 L313,191 C310,208 307,228 304,243 C305,248 306,256 306,266 C306,284 305,302 303,313 C305,320 306,327 304,331 L285,330 C284,326 289,320 292,314 C290,308 288,299 287,286 C286,268 287,254 289,244 C285,226 284,204 284,184 C283,171 285,160 288,151 C286,140 285,127 285,114 L284,96 C282,104 280,114 276,124 C272,140 266,158 260,174 L255,186 L249,194 C245,196 240,193 241,189 L245,174 C248,158 254,138 258,118 C262,96 264,82 270,74 C279,66 293,63 305,61 Z"/>';

const FRONT_SHAPES = {
  upper_traps: [
    'M97,53 C92,61 83,65 73,67 C82,70 92,69 99,64 Z',
    'M113,53 C118,61 127,65 137,67 C128,70 118,69 111,64 Z'
  ],
  front_delts: [
    'M73,67 C60,69 54,80 55,96 C63,96 71,90 74,77 Z',
    'M137,67 C150,69 156,80 155,96 C147,96 139,90 136,77 Z'
  ],
  chest: [
    'M76,72 C86,68 97,70 104,76 L104,100 C95,103 82,101 75,93 C73,85 74,77 76,72 Z',
    'M134,72 C124,68 113,70 106,76 L106,100 C115,103 128,101 135,93 C137,85 136,77 134,72 Z'
  ],
  serratus: [
    'M75,97 C80,103 83,109 82,118 C78,115 74,109 74,100 Z',
    'M135,97 C130,103 127,109 128,118 C132,115 136,109 136,100 Z'
  ],
  biceps: [
    'M55,97 C63,96 70,92 72,98 C70,111 66,122 59,126 C52,125 50,113 55,97 Z',
    'M155,97 C147,96 140,92 138,98 C140,111 144,122 151,126 C158,125 160,113 155,97 Z'
  ],
  forearms: [
    'M48,128 C54,125 60,127 61,134 C59,149 54,163 48,173 L38,172 C38,158 42,141 48,128 Z',
    'M162,128 C156,125 150,127 149,134 C151,149 156,163 162,173 L172,172 C172,158 168,141 162,128 Z'
  ],
  abs: [
    'M93,104 L103,104 L103,116 L92,116 Z',
    'M107,104 L117,104 L118,116 L107,116 Z',
    'M92,119 L103,119 L103,132 L92,132 Z',
    'M107,119 L118,119 L118,132 L107,132 Z',
    'M92,135 L103,135 L103,148 L93,148 Z',
    'M107,135 L118,135 L117,148 L107,148 Z',
    'M94,151 L103,151 L103,166 C99,165 95,160 94,151 Z',
    'M107,151 L116,151 C115,160 111,165 107,166 Z'
  ],
  obliques: [
    'M79,117 C84,118 88,120 89,125 L89,157 C84,156 79,152 77,144 C76,133 77,124 79,117 Z',
    'M131,117 C126,118 122,120 121,125 L121,157 C126,156 131,152 133,144 C134,133 133,124 131,117 Z'
  ],
  hip_flexors: [
    'M77,157 C84,162 92,168 98,178 C88,181 80,179 75,173 C74,167 75,162 77,157 Z',
    'M133,157 C126,162 118,168 112,178 C122,181 130,179 135,173 C136,167 135,162 133,157 Z'
  ],
  quads: [
    'M76,177 C85,179 93,183 99,190 C99,212 96,232 91,243 C83,245 78,240 76,229 C73,211 73,193 76,177 Z',
    'M134,177 C125,179 117,183 111,190 C111,212 114,232 119,243 C127,245 132,240 134,229 C137,211 137,193 134,177 Z'
  ],
  adductors: [
    'M103,189 C100,191 98,197 97,207 C96,219 96,228 98,233 C101,224 103,208 103,189 Z',
    'M107,189 C110,191 112,197 113,207 C114,219 114,228 112,233 C109,224 107,208 107,189 Z'
  ],
  tibialis: [
    'M80,257 C85,256 89,261 90,275 C90,292 88,305 85,311 C80,307 78,288 80,257 Z',
    'M130,257 C125,256 121,261 120,275 C120,292 122,305 125,311 C130,307 132,288 130,257 Z'
  ],
  foot_ankle: [
    'M82,312 L93,312 C95,321 96,328 93,330 L76,329 C76,323 79,318 82,312 Z',
    'M128,312 L117,312 C115,321 114,328 117,330 L134,329 C134,323 131,318 128,312 Z'
  ]
};

const BACK_SHAPES = {
  upper_traps: [
    'M307,52 L323,52 C328,62 337,66 347,68 C336,75 324,78 315,79 C306,78 294,75 283,68 C293,66 302,62 307,52 Z'
  ],
  mid_low_traps: [
    'M315,80 C325,80 333,85 334,94 C332,105 323,116 315,126 C307,116 298,105 296,94 C297,85 305,80 315,80 Z'
  ],
  rear_delts: [
    'M283,69 C270,70 264,81 265,97 C273,96 281,91 285,79 Z',
    'M347,69 C360,70 366,81 365,97 C357,96 349,91 345,79 Z'
  ],
  rotator_cuff: [
    'M286,78 C293,78 297,84 296,95 C292,100 285,100 282,95 C281,88 283,82 286,78 Z',
    'M344,78 C337,78 333,84 334,95 C338,100 345,100 348,95 C349,88 347,82 344,78 Z'
  ],
  lats: [
    'M283,98 C290,102 298,105 302,113 C305,123 305,135 301,143 C293,141 287,133 284,121 C282,111 282,104 283,98 Z',
    'M347,98 C340,102 332,105 328,113 C325,123 325,135 329,143 C337,141 343,133 346,121 C348,111 348,104 347,98 Z'
  ],
  triceps: [
    'M264,98 C272,97 279,94 281,100 C280,113 275,124 268,127 C261,126 259,114 264,98 Z',
    'M366,98 C358,97 351,94 349,100 C350,113 355,124 362,127 C369,126 371,114 366,98 Z'
  ],
  forearms: [
    'M258,128 C264,125 270,127 271,134 C269,149 264,163 258,173 L248,172 C248,158 252,141 258,128 Z',
    'M372,128 C366,125 360,127 359,134 C361,149 366,163 372,173 L382,172 C382,158 378,141 372,128 Z'
  ],
  erectors: [
    'M305,127 C310,127 313,131 313,144 L313,164 C308,165 302,163 300,155 C299,143 301,133 305,127 Z',
    'M325,127 C320,127 317,131 317,144 L317,164 C322,165 328,163 330,155 C331,143 329,133 325,127 Z'
  ],
  obliques: [
    'M288,136 C294,139 299,142 300,149 L298,161 C292,160 288,156 286,149 C286,143 286,139 288,136 Z',
    'M342,136 C336,139 331,142 330,149 L332,161 C338,160 342,156 344,149 C344,143 344,139 342,136 Z'
  ],
  glute_med: [
    'M286,160 C294,158 302,160 306,166 C298,170 291,173 284,174 C283,168 284,163 286,160 Z',
    'M344,160 C336,158 328,160 324,166 C332,170 339,173 346,174 C347,168 346,163 344,160 Z'
  ],
  glutes: [
    'M284,175 C294,170 307,168 314,172 L314,199 C305,204 291,203 285,194 C282,187 282,180 284,175 Z',
    'M346,175 C336,170 323,168 316,172 L316,199 C325,204 339,203 345,194 C348,187 348,180 346,175 Z'
  ],
  adductors: [
    'M313,200 C310,202 308,209 307,221 C308,228 310,232 312,231 C314,221 314,209 313,200 Z',
    'M317,200 C320,202 322,209 323,221 C322,228 320,232 318,231 C316,221 316,209 317,200 Z'
  ],
  hamstrings: [
    'M285,198 C294,203 305,203 308,207 C308,223 306,238 300,246 C292,247 287,242 285,231 C283,218 283,206 285,198 Z',
    'M345,198 C336,203 325,203 322,207 C322,223 324,238 330,246 C338,247 343,242 345,231 C347,218 347,206 345,198 Z'
  ],
  calves: [
    'M287,256 C294,254 303,257 305,268 C306,282 303,298 298,310 L290,310 C286,297 284,277 287,256 Z',
    'M343,256 C336,254 327,257 325,268 C324,282 327,298 332,310 L340,310 C344,297 346,277 343,256 Z'
  ],
  foot_ankle: [
    'M289,310 L300,310 C302,320 303,328 299,330 L286,329 C286,322 287,316 289,310 Z',
    'M341,310 L330,310 C328,320 327,328 331,330 L344,329 C344,322 343,316 341,310 Z'
  ]
};

// Translucent anatomical heart overlay over the left-center thoracic cavity (viewer's right side of chest).
function heartMarkup(role, interactive) {
  const cls = 'mm-heart' + (role ? ' mm-' + role : ' mm-off');
  const title = muscleRegionById.cardio.label + (role === 'primary' ? ' · 메인 타깃' : role === 'secondary' ? ' · 보조 타깃' : '');
  return '<g class="' + cls + '" data-muscle="cardio" data-role="' + (role || 'none') + '"' +
    (interactive ? ' tabindex="0" role="button" aria-label="' + esc(title) + ' 전환"' : '') + '>' +
    '<title>' + esc(title) + '</title>' +
    '<circle class="mm-heart-aura" cx="114.5" cy="87.5" r="16.5"/>' +
    '<path class="mm-heart-vessel" d="M111,76 C111,71 116,70 118,74 M114,75 C115,72 119,73 119,77"/>' +
    '<path class="mm-heart-organ" d="M114.5,79.2 C111.4,75.4 104.5,76.8 104.2,83.2 C103.9,89.4 111.1,94.4 116.4,98.6 C120.9,93.7 125.6,88.8 124.7,82.6 C123.9,76.8 117.7,75.6 114.5,79.2 Z"/>' +
    '<path class="mm-heart-sheen" d="M108.4,81.4 C107.6,84.0 108.9,87.4 111.5,89.6"/>' +
    '</g>';
}

function roleOf(targets, id) {
  if (targets.primary.includes(id)) return 'primary';
  if (targets.secondary.includes(id)) return 'secondary';
  return '';
}

function renderRegionGroup(shapes, targets, interactive) {
  return Object.entries(shapes).map(([id, paths]) => {
    const role = roleOf(targets, id);
    const label = muscleRegionById[id].label;
    const suffix = role === 'primary' ? ' · 메인 타깃' : role === 'secondary' ? ' · 보조 타깃' : '';
    const cls = 'mm-region' + (role ? ' mm-' + role : '');
    return '<g class="' + cls + '" data-muscle="' + id + '" data-role="' + (role || 'none') + '"' +
      (interactive ? ' tabindex="0" role="button" aria-label="' + esc(label + suffix) + ' 전환"' : '') + '>' +
      '<title>' + esc(label + suffix) + '</title>' +
      paths.map(d => '<path d="' + d + '"/>').join('') +
      '</g>';
  }).join('');
}

export function muscleMapSvg(targets, {interactive = false} = {}) {
  const cardioRole = roleOf(targets, 'cardio');
  const label = '타깃 근육도 · 메인 ' + (targets.primary.map(id => muscleRegionById[id].short).join(', ') || '없음') +
    ' · 보조 ' + (targets.secondary.map(id => muscleRegionById[id].short).join(', ') || '없음');
  return '<svg class="muscle-svg' + (interactive ? ' interactive' : '') + '" viewBox="0 0 420 356" role="img" aria-label="' + esc(label) + '">' +
    '<g class="mm-view-front">' + FRONT_SILHOUETTE + renderRegionGroup(FRONT_SHAPES, targets, interactive) + heartMarkup(cardioRole, interactive) + '</g>' +
    '<g class="mm-view-back">' + BACK_SILHOUETTE + renderRegionGroup(BACK_SHAPES, targets, interactive) + '</g>' +
    '<text class="mm-caption" x="105" y="349" text-anchor="middle">전면 · FRONT</text>' +
    '<text class="mm-caption" x="315" y="349" text-anchor="middle">후면 · BACK</text>' +
    '</svg>';
}

function cycleRegion(draft, id) {
  const wasPrimary = draft.primary.includes(id);
  const wasSecondary = draft.secondary.includes(id);
  draft.primary = draft.primary.filter(x => x !== id);
  draft.secondary = draft.secondary.filter(x => x !== id);
  if (!wasPrimary && !wasSecondary) draft.primary = normalizeMuscleList([...draft.primary, id]);
  else if (wasPrimary) draft.secondary = normalizeMuscleList([...draft.secondary, id]);
}

function openMuscleEditor(exerciseId, currentTargets, previousOverride, onSaved) {
  const ex = exerciseById[exerciseId];
  const base = defaultMuscleTargets(exerciseId);
  const draft = {primary: [...currentTargets.primary], secondary: [...currentTargets.secondary]};

  const groupsHtml = muscleGroups.map(group => {
    const items = muscleRegions.filter(r => r.group === group.id);
    return '<fieldset class="mm-group"><legend>' + esc(group.label) + '</legend>' +
      items.map(r =>
        '<div class="mm-row" data-mm-row="' + r.id + '">' +
          '<span class="mm-name">' + esc(r.label) + '</span>' +
          '<div class="mm-checks">' +
            '<label class="mm-check mm-check-primary"><input type="checkbox" data-mm-role="primary" value="' + r.id + '"><span>메인</span></label>' +
            '<label class="mm-check mm-check-secondary"><input type="checkbox" data-mm-role="secondary" value="' + r.id + '"><span>보조</span></label>' +
          '</div>' +
        '</div>'
      ).join('') + '</fieldset>';
  }).join('');

  modal(ex.nameKo + ' · 타깃 부위 수정',
    '<form class="mm-editor">' +
      '<p class="mm-help">메인(붉은색) 또는 보조(푸른색)를 체크하거나 그림의 부위를 직접 눌러 변경하세요. 심폐·심장을 체크하면 가슴에 반투명 심장이 표시됩니다.</p>' +
      '<div class="mm-preview" data-mm-preview></div>' +
      '<div class="mm-legend">' +
        '<span><i class="mm-dot mm-dot-primary"></i>메인 타깃 (붉은색)</span>' +
        '<span><i class="mm-dot mm-dot-secondary"></i>보조 타깃 (푸른색)</span>' +
        '<span><i class="mm-dot mm-dot-heart"></i>심폐 · 심장</span>' +
      '</div>' +
      '<div class="mm-checklist">' + groupsHtml + '</div>' +
      '<p class="intensity-error" role="alert"></p>' +
      '<div class="intensity-actions">' +
        '<button class="soft-btn" type="button" data-muscle-default>기본값 불러오기</button>' +
        '<button class="primary-btn" type="submit">내 설정 저장</button>' +
      '</div>' +
    '</form>',
    dialog => {
      const form = dialog.querySelector('form');
      const preview = form.querySelector('[data-mm-preview]');
      const error = form.querySelector('[role=alert]');

      function syncUi() {
        preview.innerHTML = muscleMapSvg(draft, {interactive: true});
        for (const box of form.querySelectorAll('input[data-mm-role]')) {
          const list = box.dataset.mmRole === 'primary' ? draft.primary : draft.secondary;
          box.checked = list.includes(box.value);
        }
        error.textContent = '';
      }

      form.addEventListener('change', event => {
        const box = event.target.closest('input[data-mm-role]');
        if (!box) return;
        const id = box.value, role = box.dataset.mmRole;
        draft.primary = draft.primary.filter(x => x !== id);
        draft.secondary = draft.secondary.filter(x => x !== id);
        if (box.checked) {
          if (role === 'primary') draft.primary = normalizeMuscleList([...draft.primary, id]);
          else draft.secondary = normalizeMuscleList([...draft.secondary, id]);
        }
        syncUi();
      });

      preview.addEventListener('click', event => {
        const g = event.target.closest('[data-muscle]');
        if (!g) return;
        cycleRegion(draft, g.dataset.muscle);
        syncUi();
      });

      preview.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const g = event.target.closest('[data-muscle]');
        if (!g) return;
        event.preventDefault();
        cycleRegion(draft, g.dataset.muscle);
        syncUi();
      });

      form.querySelector('[data-muscle-default]').onclick = () => {
        draft.primary = [...base.primary];
        draft.secondary = [...base.secondary];
        syncUi();
      };

      form.onsubmit = event => {
        event.preventDefault();
        try {
          saveMuscleTargets(exerciseId, {primary: draft.primary, secondary: draft.secondary}, previousOverride);
        } catch (err) {
          error.textContent = err.message;
          return;
        }
        dialog.close();
        onSaved();
        notify('이 운동의 타깃 부위 설정을 저장했습니다.');
      };

      syncUi();
    }
  );
}

export function mountMusclePanel(panel, exerciseId) {
  const ex = exerciseById[exerciseId];
  function draw(focusEdit = false) {
    const overrides = readStore().muscleOverrides || {};
    const targets = muscleTargetsFor(exerciseId, overrides);
    const primaryNames = targets.customized
      ? targets.primary.map(id => muscleRegionById[id].label)
      : ex.primaryMuscles;
    const secondaryNames = targets.customized
      ? targets.secondary.map(id => muscleRegionById[id].label)
      : [...ex.secondaryMuscles, ...ex.stabilizers];
    const cardioRole = roleOf(targets, 'cardio');
    const chips = (names, kind) => names.length
      ? names.map(name => '<span class="mm-chip mm-chip-' + kind + '">' + esc(name) + '</span>').join('')
      : '<span class="mm-none">없음</span>';

    panel.innerHTML =
      '<div class="mm-head">' +
        '<h3>관련 근육' + (targets.customized ? ' <small class="mm-custom-tag">내 설정</small>' : '') + '</h3>' +
        '<button type="button" class="soft-btn mm-edit-btn" data-edit-muscles>' + icon('edit', 14) + '수정</button>' +
      '</div>' +
      '<div class="mm-legend">' +
        '<span><i class="mm-dot mm-dot-primary"></i>메인 타깃</span>' +
        '<span><i class="mm-dot mm-dot-secondary"></i>보조 · 안정화근</span>' +
        (cardioRole ? '<span><i class="mm-dot mm-dot-heart' + (cardioRole === 'secondary' ? ' mm-dot-heart-secondary' : '') + '"></i>심폐 · 심장 (' + (cardioRole === 'primary' ? '메인' : '보조') + ')</span>' : '') +
      '</div>' +
      '<div class="mm-stage">' + muscleMapSvg(targets) + '</div>' +
      '<div class="mm-summary">' +
        '<div class="meta-row"><span>메인 타깃 (주동근)</span><div class="mm-chips">' + chips(primaryNames, 'primary') + '</div></div>' +
        '<div class="meta-row"><span>보조 · 안정화근</span><div class="mm-chips">' + chips(secondaryNames, 'secondary') + '</div></div>' +
      '</div>' +
      '<small>색상과 근육 구분은 정성적 설명이며 개인별 근활성 측정치는 제공하지 않습니다. 수정 버튼으로 타깃 부위를 직접 커스텀할 수 있습니다.</small>';

    const editBtn = panel.querySelector('[data-edit-muscles]');
    editBtn.onclick = () => openMuscleEditor(exerciseId, targets, overrides[exerciseId] ?? null, () => draw(true));
    if (focusEdit) editBtn.focus({preventScroll: true});
  }
  draw();
}
