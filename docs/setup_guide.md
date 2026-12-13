# Weekend Quest! 서비스 세팅 가이드 (Firebase · Google · Unsplash · Vercel)

앱은 키가 하나도 없어도 동작합니다(목업 퀘스트, 자리표시 사진, 로컬 파일 계정). 아래 순서대로 하나씩 켜면 됩니다.
모든 값은 프로젝트 루트의 `.env.local` 파일에 넣습니다(`.env.example`을 복사해서 만드세요). `.env.local`은 Git에 올라가지 않습니다.

```powershell
Copy-Item .env.example .env.local
```

| 순서 | 무엇을 | 얻는 값 | 소요 |
| --- | --- | --- | --- |
| 1 | Firebase 프로젝트 + 웹 앱 | `NEXT_PUBLIC_FIREBASE_*` 4개 | 5분 |
| 2 | Google 로그인 켜기 | (값 없음, 콘솔 설정) | 2분 |
| 3 | Firestore 데이터베이스 | (값 없음, 콘솔 설정) | 3분 |
| 4 | 서비스 계정 키 | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | 3분 |
| 5 | Gemini API 키 (AI 추천) | `GEMINI_API_KEY` | 2분 |
| 6 | Unsplash API 키 (사진) | `UNSPLASH_ACCESS_KEY` | 3분 |
| 7 | 보안 비밀값 2개 | `SESSION_SECRET`, `CRON_SECRET` | 1분 |
| 8 | 로컬 확인 | `npm run check:setup` | 2분 |
| 9 | Vercel 배포 | 환경변수 입력 + 승인된 도메인 추가 | 10분 |

> 참고: "Google API"는 두 가지입니다. **Google 로그인**은 Firebase가 알아서 처리하므로 Google Cloud에서 따로 OAuth 클라이언트를 만들 필요가 없습니다(2단계). **Gemini**는 별도 API 키입니다(5단계).

---

## 1. Firebase 프로젝트와 웹 앱 만들기

1. https://console.firebase.google.com 에 Google 계정으로 로그인합니다.
2. **프로젝트 추가** → 이름 입력(예: `weekendquest`) → Google Analytics는 **사용 안 함**으로 두고 만들기.
3. 프로젝트 홈에서 **웹(`</>`) 아이콘** 클릭 → 앱 닉네임 입력(예: `weekendquest-web`) → "Firebase Hosting 설정"은 **체크하지 않음**(Vercel을 쓰므로) → 앱 등록.
4. 화면에 `firebaseConfig`가 나옵니다. 다음 4개를 `.env.local`에 옮깁니다(나중에 보려면 ⚙ 프로젝트 설정 → 일반 → 내 앱).

```
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=weekendquest-xxxx.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=weekendquest-xxxx
NEXT_PUBLIC_FIREBASE_APP_ID=1:1234567890:web:abcdef
```

이 값들은 브라우저에 공개되는 설정값이라 비밀이 아닙니다.

## 2. Google 로그인 켜기

1. 왼쪽 메뉴 **빌드 → Authentication → 시작하기**.
2. **로그인 방법** 탭 → **Google** → **사용 설정** 켜기.
3. **프로젝트 공개용 이름**과 **프로젝트 지원 이메일**(내 Gmail)을 고르고 **저장**.
4. **설정 → 승인된 도메인**에 `localhost`가 이미 있는지 확인합니다(기본 포함). 배포 후에는 Vercel 주소를 여기에 **추가**해야 합니다(9단계).

이 앱은 이메일/휴대폰번호 로그인을 Firebase에 맡기지 않으므로 다른 로그인 방법은 켜지 않습니다. Google 로그인에서는 Google이 인증한 Gmail 주소가 그대로 ID가 됩니다.

## 3. Firestore 데이터베이스 만들기

1. **빌드 → Firestore Database → 데이터베이스 만들기**.
2. 위치: 한국 사용자라면 `asia-northeast3 (서울)` 권장(**나중에 바꿀 수 없음**).
3. 모드: **프로덕션 모드로 시작**.
4. **규칙** 탭에 프로젝트의 `firestore.rules` 내용을 붙여넣고 **게시**합니다. 브라우저의 직접 접근을 전부 막는 규칙입니다. 앱 서버는 서비스 계정(Admin SDK)으로 접근하므로 이 규칙의 영향을 받지 않습니다.

터미널로 올리고 싶다면(선택): `npm i -g firebase-tools` → `firebase login` → `firebase use <프로젝트ID>` → `firebase deploy --only firestore:rules`.

## 4. 서비스 계정 키 만들기 (서버 전용, 비밀!)

1. ⚙ **프로젝트 설정 → 서비스 계정 → 새 비공개 키 생성**. JSON 파일이 내려받아집니다.
2. 파일 안의 세 값을 `.env.local`에 옮깁니다.

```
FIREBASE_PROJECT_ID=weekendquest-xxxx
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@weekendquest-xxxx.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"
```

- `FIREBASE_PRIVATE_KEY`는 **큰따옴표로 감싸고**, JSON 파일 안의 `\n` 글자를 그대로 둡니다.
- 대신 JSON 전체를 한 줄로 `FIREBASE_SERVICE_ACCOUNT_JSON=` 에 넣어도 됩니다.
- 내려받은 JSON 파일은 **Git 폴더에 두지 말고**, 값을 옮긴 뒤 안전한 곳에 보관하거나 삭제하세요. 이 키가 유출되면 데이터베이스 전체가 열리므로 채팅/스크린샷에 올리지 마세요.

이 키가 들어가면 앱은 자동으로 로컬 파일 대신 Firestore를 사용합니다.

## 5. Gemini API 키 (AI 퀘스트 추천)

1. https://aistudio.google.com/apikey 에 로그인 → **Create API key**.
2. `.env.local`:

```
GEMINI_API_KEY=AIza...
GEMINI_MODEL=gemini-2.5-flash
# 혼잡/한도/오류 시 자동 순차 전환: gemini-2.5-flash -> gemini-3.5-flash -> gemini-4-hydrogen -> gemini-3.5-flash-lite -> gemini-3.1-flash-lite -> gemini-3.8-flash -> gemini-3.7-flash -> gemma-4-31b-it
```

키가 없으면 앱은 미리 준비된 추천(목업)을 사용합니다. 무료 한도를 넘으면 429 오류가 나며, 이때도 목업으로 자동 전환됩니다.

## 6. Unsplash API 키 (사진)

> Pexels는 현재 **새 API 키 발급을 중단**했습니다. 그래서 Unsplash를 씁니다. Pexels 코드는 예비로 남아 있지만 `PEXELS_ENABLED=false` 라서 키가 있어도 **절대 사용되지 않습니다**(코드에서 직접 true로 바꿀 때만 켜짐).

1. https://unsplash.com/join 에서 무료 회원가입.
2. https://unsplash.com/oauth/applications → **New Application** → 약관 동의 → 앱 이름(예: Weekend Quest)과 설명 입력.
3. 만들어진 앱 화면의 **Access Key**를 복사합니다. (**Secret Key는 쓰지 않으니** 넣지 마세요.)
4. `.env.local`:

```
UNSPLASH_ACCESS_KEY=...
```

- 처음에는 "데모 모드"로 시간당 50회 호출 제한이 있습니다. 앱이 서버에서 같은 검색어를 6시간 동안 저장해 두므로 개인 사용에는 충분합니다. 사용자가 늘면 Unsplash에서 "Apply for Production"으로 시간당 1,000회로 올릴 수 있습니다.
- 규칙(앱이 이미 지킵니다): 사진 아래에 촬영자 이름과 Unsplash 링크를 표시하고, Unsplash가 준 이미지 주소를 그대로 사용합니다.
- 키가 없거나 한도를 넘으면 카테고리 색상 자리표시가 나옵니다.
### 카드 배경 사진 (자동)
- 로비 카드 7장의 배경 사진은 Unsplash 사진을 DB(`wq_card_photos`)에 모아 두고 쓰며, 별도 설정은 필요 없습니다(`UNSPLASH_ACCESS_KEY`만 있으면 됩니다).
- 처음 접속한 사람이 있을 때 카드마다 5장씩 자동 생성되고, 이후 매일 새벽(한국 시간 약 03:23, `vercel.json`의 cron) 카드마다 계절에 맞는 사진이 1장씩(카드 배경 불투명도 75~85%) 추가됩니다. 30일이 지난 사진은 삭제됩니다.
- 레벨 카드의 그림 자리도 같은 방식입니다(`wq_hud_photos`): 처음에 레벨 테마별 1장씩 10장, 이후 매일 1장, 최대 30장/30일 보관(오래된 것부터 삭제). 사진을 누르면 직전 사진으로 한 장씩 넘어가고 끝에 닿으면 처음으로 돌아옵니다.
- 어떤 날 생성에 실패하면 그냥 건너뛰고 다음 날 다시 시도합니다. 수동으로 돌리려면 `/api/cron/card-photos`를 `Authorization: Bearer <CRON_SECRET>` 헤더로 호출하세요.

## 7. 보안 비밀값 2개 만들기

로그인 쿠키 서명용(`SESSION_SECRET`)과 만료 데이터 삭제 작업용(`CRON_SECRET`)입니다. 각각 다른 값을 만드세요.

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

```
SESSION_SECRET=<위에서 나온 값>
CRON_SECRET=<한 번 더 실행해서 나온 값>
```

`SESSION_SECRET`을 바꾸면 모든 사용자가 로그아웃됩니다. 한번 정하면 바꾸지 마세요.

## 8. 로컬에서 확인

```powershell
npm run check:setup   # 설정된 항목과 Firestore 연결을 확인
npm run build
npm run start         # http://localhost:3000
```

확인 순서:
1. 로비 → 카드 클릭 → 로그인 화면 → **Google로 계속하기** → 구글 계정 선택 → 로비로 이동.
2. 마이페이지에서 ID가 내 Gmail인지 확인.
3. 퀘스트를 한 번 검색한 뒤 Firebase 콘솔 **Firestore Database → 데이터**에서 `wq_accounts` 컬렉션에 계정과 `searches`가 생겼는지 확인.
4. 사진에 Unsplash 크레딧(촬영자 이름 + Unsplash 링크)이 보이는지, AI 추천이 목업과 다르게 나오는지 확인.

## 9. Vercel 배포

1. https://vercel.com 에서 GitHub 계정으로 로그인 → **Add New → Project** → `byki6768/weekendquest` 가져오기. Framework는 Next.js로 자동 인식됩니다. Build Command는 `npm run build`(웹팩 빌드, Serwist용)입니다.
2. **Environment Variables**에 `.env.local`의 값을 모두 입력합니다(`NEXT_PUBLIC_FIREBASE_*` 4개, `FIREBASE_*` 3개, `GEMINI_*`, `UNSPLASH_ACCESS_KEY`, `SESSION_SECRET`, `CRON_SECRET`).
   - `FIREBASE_PRIVATE_KEY`는 JSON 안의 값을 **큰따옴표 없이**, `\n`이 들어간 한 줄 그대로 붙여넣습니다(`-----BEGIN ...` 부터 `...END PRIVATE KEY-----\n` 까지). 헷갈리면 `FIREBASE_SERVICE_ACCOUNT_JSON`에 JSON 전체를 한 줄로 넣는 방법이 더 안전합니다.
3. **Deploy**. 배포 주소(`https://xxxx.vercel.app`)가 나옵니다.
4. **Firebase 콘솔 → Authentication → 설정 → 승인된 도메인 → 도메인 추가**에 `xxxx.vercel.app`(나중에 연결할 커스텀 도메인도)을 추가합니다. 이걸 빼먹으면 Google 로그인 팝업에서 `auth/unauthorized-domain` 오류가 납니다.
5. `vercel.json`이 매일 새벽 `/api/cron/cleanup`을 호출해 만료된 계정(게스트 72시간, 회원 마지막 로그인 후 100일)을 지웁니다. Vercel이 `CRON_SECRET`을 자동으로 인증 헤더에 붙여 줍니다.

## 문제 해결

| 증상 | 원인 / 해결 |
| --- | --- |
| Google 팝업에서 `auth/unauthorized-domain` | 승인된 도메인에 현재 주소 추가(2단계, 9-4) |
| Google 버튼이 "Google 로그인이 아직 설정되지 않았어요" | `NEXT_PUBLIC_FIREBASE_*` 4개 또는 서버의 `FIREBASE_*` 3개가 비어 있음. 값을 바꾼 뒤에는 서버를 다시 시작/재배포 |
| `check:setup`에서 Firestore `NOT_FOUND` 또는 `5` | 3단계의 데이터베이스를 아직 만들지 않음 |
| `PERMISSION_DENIED` | 서비스 계정이 다른 프로젝트 것이거나 권한이 제거됨. 4단계 키를 다시 발급 |
| `Invalid PEM formatted message` / `private key` 오류 | `FIREBASE_PRIVATE_KEY`의 `\n`이 깨짐. 따옴표/줄바꿈을 확인하거나 JSON 한 줄 방식 사용 |
| 팝업이 바로 닫힘 | 브라우저의 팝업 차단 해제 |
| AI 추천이 늘 같은 목업 | `GEMINI_API_KEY` 미설정 또는 한도 초과(429) |
| 사진이 색상 자리표시 | `UNSPLASH_ACCESS_KEY` 미설정 또는 한도 초과(데모 모드 시간당 50회) |

## 보안 체크리스트
- `.env.local`과 서비스 계정 JSON 파일은 Git에 올리지 않습니다(`.gitignore`가 `.env*`를 이미 제외합니다).
- `FIREBASE_*`, `SESSION_SECRET`, `CRON_SECRET`, `GEMINI_API_KEY`, `UNSPLASH_ACCESS_KEY`는 **서버 전용**입니다. `NEXT_PUBLIC_`으로 시작하는 값만 브라우저에 공개됩니다.
- Firestore 규칙은 모든 클라이언트 접근을 막은 상태로 유지합니다.
- 비밀번호는 암호화(scrypt 해시)되어 저장되며 화면에는 표시되지 않습니다.
