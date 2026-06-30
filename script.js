let targetHour = 0;
let targetMinute = 0;

let isLoggedIn = false;       // 회원가입 전면 통과 시 true로 변경됨
let shotgunMode = false;
let signupDefeated = false;
let isAdmin = false;          // 👑 관리자 치트키 플래그 추가

/* 푸터 메뉴 클릭 제어 (로그인 전후 분기) */
document.querySelectorAll(".need-login").forEach(link => {
    link.addEventListener("click", (e) => {
        // 1. 회원가입/로그인 완료 전이면 접근 불가 (loginBtn이 화면에 남아있다면 아직 로그인 전)
        if (!isLoggedIn || loginBtn.style.display !== "none") {
            e.preventDefault();
            alert("회원가입 및 로그인을 먼저 진행해야 합니다.");
            return;
        }

        // 2. 로그인 완료된 상태에서의 동작 분기
        if (link.id === "github-link") {
            // 깃허브는 새 탭으로 열리도록 냅둠
            return; 
        } 
        
        if (link.id === "project-link" || link.id === "contact-link") {
            // 👑 관리자(isAdmin)가 아닐 때만 입장 차단
            if (!isAdmin) {
                e.preventDefault();
                alert("관리자만 입장 가능합니다.");
            }
        } 
        
        if (link.id === "about-link") {
            e.preventDefault();
            document.getElementById("about-modal").style.display = "block";
        }
    });
});

/* ABOUT 모달 닫기 이벤트 (문서 렌더링 이후 할당을 위해 body 클릭 이벤트로 위임하거나 하단에 둬도 됩니다) */
document.addEventListener("click", (e) => {
    if (e.target && e.target.id === "about-close") {
        document.getElementById("about-modal").style.display = "none";
    }
});
/* 요소 가져오기 */
const loginBtn = document.getElementById("login-btn");
const spinner = document.getElementById("loading-spinner");
const signupBtn = document.getElementById("signup-btn");
const supportBtn = document.getElementById("support-btn");
const container = document.querySelector(".container");

/* 모달 및 공통 폼 제어 요소 */
const signupModal = document.getElementById("signup-modal");
const modalTitle = document.getElementById("signup-modal-title");
const signupCloseBtn = document.getElementById("signup-close");
const signupSubmitBtn = document.getElementById("signup-submit");

let modalMode = "signup"; // "signup" | "login" 분기 스위치

const step1Area = document.getElementById("signup-step1-area");
const step2Area = document.getElementById("signup-step2-area");
const termsBox = document.getElementById("terms-box");
const termsCounter = document.getElementById("terms-counter");

/* 📜 2단계: 약관 변수 */
let currentTermPage = 0;
const totalTermPages = 12;
let hasScrolledToBottom = false;

/* 🔌 3단계: 발전기 퍼즐 변수 */
const step3Area = document.getElementById("signup-step3-area");
const puzzleGrid = document.getElementById("puzzle-grid");
const puzzleCounter = document.getElementById("puzzle-counter");

const PUZZLE_SIZE = 8;          
const PUZZLE_PAIRS = (PUZZLE_SIZE * PUZZLE_SIZE) / 2; 
const CELL_COUNT = PUZZLE_SIZE * PUZZLE_SIZE; 
const PUZZLE_COLORS = [
    "#a4de02", "#4fc3f7", "#ce93d8", "#81c784",
    "#3f3fd4", "#ffb74d", "#ffd54f", "#ff8a65",
    "#e57373", "#64b5f6", "#aed581", "#ba68c8",
    "#4db6ac", "#f06292", "#90a4ae", "#dce775"
];
let puzzleSelected = [];     
let puzzleMatchedCount = 0;
let puzzleCells = [];        
let puzzleLinesSvg = null;

/* 🧍 4단계: 이미지 퀴즈 변수 */
const step4Area = document.getElementById("signup-step4-area");
const imagequizGrid = document.getElementById("imagequiz-grid");
const imagequizCounter = document.getElementById("imagequiz-counter");
const TOTAL_IMAGEQUIZ_ROUNDS = 3;

let currentImagequizRound = 0;
let imagequizSelectedTiles = [];
let imagequizCurrentAnswer = []; 

/* ⚡ 5단계: 반응속도 테스트 변수 */
const step5Area = document.getElementById("signup-step5-area");
const reactionZone = document.getElementById("reaction-zone");
const reactionMessage = document.getElementById("reaction-message");
const reactionResult = document.getElementById("reaction-result");
const REACTION_LIMIT_MS = 250; // 250ms 이하만 통과 (지옥 난이도)

let reactionState = "idle"; // idle | waiting | go | too-soon
let reactionTimeoutId = null;
let reactionStartTime = 0;


// ========================================================
// 🔐 로그인 버튼 클릭 이벤트 핸들러 (버퍼링 차등 적용 기믹)
// ========================================================
loginBtn.addEventListener("click", () => {
    loginBtn.style.display = "none";
    spinner.style.display = "block";

    // 회원가입 미완료 시 30초, 가입 완료 시 5초 딜레이 작동
    const delayTime = isLoggedIn ? 5000 : 30000;

    setTimeout(() => {
        spinner.style.display = "none";
        loginBtn.style.display = "block";

        if (isLoggedIn) {
            // 회원가입 성공한 이력이 있다면 5초 후 로그인 전용 UI로 모달 가동
            modalMode = "login";
            modalTitle.innerText = "로그인";
            resetSignupModal();
            signupModal.style.display = "block";
            buildKeyboard();
        } else {
            // 회원가입을 깨지 못했다면 30초 대기 후 경고 창 세례
            alert("가입된 정보가 없습니다. 지옥의 회원가입 관문을 먼저 통과해주세요.");
        }
    }, delayTime);
});


// ========================================================
// 🏃 회원가입 버튼 패링 및 무빙 도망 기믹
// ========================================================
const parryTexts = [
    "왜 못맞추겠어???????!",
    "그딴 클릭으론 날 절대 못건들여",
    "내가 그냥 맞아줄거라 생각했어????",
    "MISS",
    "왜 뭐가 잘 안되니??????",
    "느려",
    "이게 다야??"
];

document.addEventListener("mousemove", (e) => {
    if (signupDefeated) return;

    const rect = signupBtn.getBoundingClientRect();
    const dx = (rect.left + rect.width / 2) - e.clientX;
    const dy = (rect.top + rect.height / 2) - e.clientY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < 200) {
        const moveX = (dx / distance) * 80;
        const moveY = (dy / distance) * 80;

        let newLeft = signupBtn.offsetLeft + moveX;
        let newTop = signupBtn.offsetTop + moveY;

        const maxLeft = container.clientWidth - signupBtn.offsetWidth;
        const maxTop = container.clientHeight - signupBtn.offsetHeight;

        if (newLeft <= 0 || newLeft >= maxLeft) newLeft = Math.random() * maxLeft;
        if (newTop <= 0 || newTop >= maxTop) newTop = Math.random() * maxTop;

        signupBtn.style.left = newLeft + "px";
        signupBtn.style.top = newTop + "px";
    }
});

signupBtn.addEventListener("click", (e) => {
    e.preventDefault();

    if (signupDefeated) {
        modalMode = "signup";
        modalTitle.innerText = "회원가입";
        resetSignupModal();
        signupModal.style.display = "block";
        buildKeyboard();
        return;
    }

    signupBtn.innerText = parryTexts[Math.floor(Math.random() * parryTexts.length)];

    const maxLeft = container.clientWidth - signupBtn.offsetWidth;
    const maxTop = container.clientHeight - signupBtn.offsetHeight;

    signupBtn.style.left = Math.random() * maxLeft + "px";
    signupBtn.style.top = Math.random() * maxTop + "px";

    setTimeout(() => {
        if (!signupDefeated) {
            signupBtn.innerText = "회원가입";
        }
    }, 800);
});

/* 고객센터 = 샷건 지급 */
supportBtn.addEventListener("click", () => {
    shotgunMode = true;
    document.body.classList.add("shotgun-mode");
    alert("Bang!!");
});

/* 🔫 샷건 발사 */
document.addEventListener("click", (e) => {
    if (!shotgunMode) return;
    if (signupDefeated) return;
    if (e.target === signupBtn) return;

    signupDefeated = true;

    const rect = signupBtn.getBoundingClientRect();
    const hole = document.createElement("div");
    hole.className = "bullet-hole";
    hole.style.left = (rect.left + rect.width / 2) + "px";
    hole.style.top = (rect.top + rect.height / 2) + "px";
    document.body.appendChild(hole);

    signupBtn.innerText = "가입 가능";
    signupBtn.style.background = "darkred";
    signupBtn.style.color = "white";
});

/* BGM 자동 재생 제어 */
const bgm = document.getElementById("bgm");
if (bgm) {
    bgm.volume = 0.8;
    document.addEventListener("click", () => {
        if (bgm.paused) {
            bgm.play();
        }
    }, { once: true });
}


// ========================================================
// 🌓 다크모드 인증 모달 시스템
// ========================================================
const darkBtn = document.getElementById("darkmode-btn");
const modal = document.getElementById("clock-modal");
const realTargetTimeEl = document.getElementById("real-target-time");

darkBtn.addEventListener("click", () => {
    const now = new Date();
    targetHour = now.getHours();
    targetMinute = now.getMinutes();

    realTargetTimeEl.innerText = 
        String(targetHour).padStart(2, "0") + ":" + 
        String(targetMinute).padStart(2, "0");

    modal.style.display = "block";
});

const submitBtn = document.getElementById("clock-submit");
const clockFace = document.getElementById("clock-face");
const hourHandEl = document.getElementById("hour-hand");
const minuteHandEl = document.getElementById("minute-hand");
const timeDisplay = document.getElementById("time-display");
const ticksGroup = document.getElementById("ticks");

const CENTER_X = 130;
const CENTER_Y = 130;

let currentHour = 12;
let currentMinute = 0;
let draggingHand = null; 

function createClockTicks() {
    for (let i = 0; i < 60; i++) {
        const angle = i * 6 * (Math.PI / 180);
        const isHourTick = i % 5 === 0;
        const r1 = isHourTick ? 108 : 114;
        const r2 = 118;
        
        const x1 = CENTER_X + r1 * Math.sin(angle);
        const y1 = CENTER_Y - r1 * Math.cos(angle);
        const x2 = CENTER_X + r2 * Math.sin(angle);
        const y2 = CENTER_Y - r2 * Math.cos(angle);
        
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", x1);
        line.setAttribute("y1", y1);
        line.setAttribute("x2", x2);
        line.setAttribute("y2", y2);
        line.setAttribute("stroke-width", isHourTick ? "2" : "0.5");
        ticksGroup.appendChild(line);
    }
}
createClockTicks();

function getAngle(clientX, clientY) {
    const rect = clockFace.getBoundingClientRect();
    const x = clientX - rect.left - CENTER_X;
    const y = clientY - rect.top - CENTER_Y;
    let angle = Math.atan2(x, -y) * (180 / Math.PI);
    if (angle < 0) angle += 360;
    return angle;
}

function updateHourHand(angle) {
    let hour = Math.floor(angle / 30);
    if (hour === 0) hour = 12;
    currentHour = hour;
    const len = 60;
    const rad = (angle - 90) * (Math.PI / 180);
    hourHandEl.setAttribute("x2", CENTER_X + len * Math.cos(rad));
    hourHandEl.setAttribute("y2", CENTER_Y + len * Math.sin(rad));
}

function updateMinuteHand(angle) {
    currentMinute = Math.round(angle / 6) % 60;
    const len = 90;
    const rad = (angle - 90) * (Math.PI / 180);
    minuteHandEl.setAttribute("x2", CENTER_X + len * Math.cos(rad));
    minuteHandEl.setAttribute("y2", CENTER_Y + len * Math.sin(rad));
}

function refreshDisplay() {
    timeDisplay.innerText =
        String(currentHour).padStart(2, "0") + ":" +
        String(currentMinute).padStart(2, "0");
}

function startDrag(hand, e) {
    draggingHand = hand;
    document.body.style.cursor = "grabbing";
    e.preventDefault();
}

hourHandEl.addEventListener("mousedown", (e) => startDrag("hour", e));
minuteHandEl.addEventListener("mousedown", (e) => startDrag("minute", e));

document.addEventListener("mousemove", (e) => {
    if (!draggingHand) return;
    const angle = getAngle(e.clientX, e.clientY);
    if (draggingHand === "hour") updateHourHand(angle);
    else if (draggingHand === "minute") updateMinuteHand(angle);
    refreshDisplay();
});

document.addEventListener("mouseup", () => {
    draggingHand = null;
    document.body.style.cursor = "default";
});

submitBtn.addEventListener("click", () => {
    const matchTargetHour = targetHour % 12 === 0 ? 12 : targetHour % 12;
    const checkHour = currentHour === matchTargetHour;
    const checkMinute = Math.abs(currentMinute - targetMinute) <= 1;

    if (checkHour && checkMinute) {
        const isDarkNow = document.body.classList.toggle("dark-mode");
        modal.style.display = "none";
        if (isDarkNow) alert("🔒 인증 성공! 다크모드가 활성화되었습니다.");
        else alert("☀️ 인증 성공! 라이트모드로 복귀합니다.");
    } else {
        alert("틀렸습니다. 현재 실제 시간과 똑같이 맞춰보세요!");
    }
});


// ========================================================
// 👑 마스터 치트키 발동 헬퍼 함수
// ========================================================
function triggerAdminPass() {
    alert("👑 마스터 치트키 발동! 즉시 관리자로 로그인되며 지옥의 회원가입 기믹이 전면 잠금해제됩니다.");
    isLoggedIn = true;
    isAdmin = true;
    signupModal.style.display = "none";
    loginBtn.style.display = "none";
    signupBtn.style.display = "none";
}

// ========================================================
// ⌨️ 1단계: 도망치는 쿼티 키보드 입력 인터페이스 (공통 사용)
// ========================================================
const qwertyContainer = document.getElementById("qwerty-keyboard");
const idInput = document.getElementById("signup-id");
const pwInput = document.getElementById("signup-pw");
const pw2Input = document.getElementById("signup-pw2");

const KEY_ROWS = [
    ["1","2","3","4","5","6","7","8","9","0"],
    ["q","w","e","r","t","y","u","i","o","p"],
    ["a","s","d","f","g","h","j","k","l"],
    ["z","x","c","v","b","n","m"],
    ["⌫","Space","Next"]
];

let activeInput = idInput;
idInput.classList.add("active");

function setActiveInput(input) {
    [idInput, pwInput, pw2Input].forEach(i => i.classList.remove("active"));
    activeInput = input;
    activeInput.classList.add("active");
}

idInput.addEventListener("click", () => setActiveInput(idInput));
pwInput.addEventListener("click", () => setActiveInput(pwInput));
pw2Input.addEventListener("click", () => setActiveInput(pw2Input));

function buildKeyboard() {
    qwertyContainer.innerHTML = "";
    const keyW = 40, keyH = 40, padX = 6, padY = 6;
    const containerW = qwertyContainer.clientWidth || 460;
    const containerH = qwertyContainer.clientHeight || 220;

    KEY_ROWS.flat().forEach((label) => {
        const btn = document.createElement("button");
        btn.className = "qwerty-key";
        btn.innerText = label;
        btn.type = "button";
        if (label === "Space") btn.style.width = "100px";
        if (label === "Next" || label === "⌫") btn.style.width = "70px";

        const w = label === "Space" ? 100 : (label === "Next" || label === "⌫" ? 70 : keyW);
        const maxLeft = containerW - w - padX;
        const maxTop = containerH - keyH - padY;

        btn.style.left = (Math.random() * maxLeft) + "px";
        btn.style.top = (Math.random() * maxTop) + "px";
        btn.addEventListener("click", () => handleKeyPress(label));
        qwertyContainer.appendChild(btn);
    });
}

function shuffleKeyboard() {
    const keys = qwertyContainer.querySelectorAll(".qwerty-key");
    const keyH = 40, padX = 6, padY = 6;
    const containerW = qwertyContainer.clientWidth || 460;
    const containerH = qwertyContainer.clientHeight || 220;

    keys.forEach((btn) => {
        const w = btn.offsetWidth || 40;
        const maxLeft = containerW - w - padX;
        const maxTop = containerH - keyH - padY;
        btn.style.left = (Math.random() * maxLeft) + "px";
        btn.style.top = (Math.random() * maxTop) + "px";
    });
}

function handleKeyPress(label) {
    if (label === "Next") {
        goToNextInput();
    } else if (label === "⌫") {
        activeInput.value = activeInput.value.slice(0, -1);
    } else if (label === "Space") {
        activeInput.value += " ";
    } else {
        activeInput.value += label;
    }
    shuffleKeyboard();
}

function goToNextInput() {
    // 👑 1. 회원가입 모드에서 아이디가 hongin이면 가상 키보드 Next 클릭 시 즉시 패스
    if (modalMode === "signup" && idInput.value === "hongin") {
        triggerAdminPass();
        return;
    }

    if (activeInput === idInput) {
        setActiveInput(pwInput);
    } else if (activeInput === pwInput) {
        if (modalMode === "login") {
            validateSignupStep1(); // 로그인 모드면 바로 비밀번호 입력 후 검증
        } else {
            setActiveInput(pw2Input);
        }
    } else {
        validateSignupStep1();
    }
}

function validateSignupStep1() {
    if (modalMode === "signup") {
        // 👑 2. 회원가입 검증 단계 진입 시 한 번 더 안전하게 체크
        if (idInput.value === "hongin") {
            triggerAdminPass();
            return;
        }

        // 회원가입 모드 검증
        if (!idInput.value || !pwInput.value || !pw2Input.value) {
            alert("모든 항목을 입력해주세요.");
            return;
        }
        if (pwInput.value !== pw2Input.value) {
            alert("비밀번호가 일치하지 않습니다.");
            return;
        }
        startTermsStep();
    } else {
        // 로그인 모드 검증
        if (!idInput.value || !pwInput.value) {
            alert("아이디와 비밀번호를 모두 입력해주세요.");
            return;
        }
        alert(`🎉 로그인 성공! 환영합니다, ${idInput.value}님!`);
        signupModal.style.display = "none";
        loginBtn.style.display = "none";
        signupBtn.style.display = "none";
    }
}


// ========================================================
// 📜 2단계: 지옥의 필수 약관 정독 시스템
// ========================================================
const baseSentences = [
    "본 포트폴리오 사이트의 이용자는 제작자의 동의 없이 샷건을 남용해서는 안 됩니다.",
    "회원가입 버튼을 클릭하는 행위는 본인의 마우스 제어력이 정상적임을 입증하는 것으로 간주합니다.",
    "이용자는 다크모드 진입 시 실제 우주 공간의 시간을 동기화해야 할 법적 의무를 집니다.",
    "제작자는 이용자의 어지러움, 분노 조절 실패, 마우스 파손에 대해 일절 책임지지 않습니다.",
    "본 시스템의 쿼티 키보드는 상하좌우 무작위로 도망칠 권리를 헌법에 보장받았습니다.",
    "약관을 끝까지 읽지 않고 스크롤을 튕기는 행위는 적발 시 즉시 무한 버퍼링 형에 처해집니다.",
    "이용자는 하루 3회 이상 포트폴리오를 감상하고 감탄사를 연발해야 합니다."
];

function generateMassiveTerms(pageNumber) {
    let result = `[제 ${pageNumber}조 항목 필수 계약서]\n\n`;
    for (let i = 0; i < 45; i++) {
        const index = (i + pageNumber) % baseSentences.length;
        result += `${i + 1}. ${baseSentences[index]}\n`;
    }
    return result;
}

function startTermsStep() {
    step1Area.style.display = "none";
    step2Area.style.display = "block";
    signupSubmitBtn.innerText = "동의 (0 / 12)";
    signupSubmitBtn.disabled = true;
    
    currentTermPage = 1;
    loadTermPage(currentTermPage);
}

function loadTermPage(page) {
    termsCounter.innerText = `필수 약관 동의 (${page} / ${totalTermPages})`;
    signupSubmitBtn.innerText = `동의 (${page} / ${totalTermPages})`;
    signupSubmitBtn.disabled = true;
    hasScrolledToBottom = false;
    
    termsBox.innerText = generateMassiveTerms(page);
    termsBox.scrollTop = 0;
}

termsBox.addEventListener("scroll", () => {
    if (termsBox.scrollHeight - termsBox.scrollTop <= termsBox.clientHeight + 5) {
        if (!hasScrolledToBottom) {
            hasScrolledToBottom = true;
            signupSubmitBtn.disabled = false;
        }
    }
});

function handleTermsSubmit() {
    if (!hasScrolledToBottom) return;
    
    if (currentTermPage < totalTermPages) {
        currentTermPage++;
        loadTermPage(currentTermPage);
    } else {
        alert("🎉 12개의 약관을 모두 정독하셨습니다. 다음 단계로 이동합니다.");
        goToGeneratorPuzzleStep(); 
    }
}


// ========================================================
// 🔌 3단계: 8x8 발전기 연결 와이어 퍼즐
// ========================================================
function buildGeneratorPuzzle() {
    puzzleGrid.innerHTML = "";
    puzzleSelected = [];
    puzzleMatchedCount = 0;
    puzzleCells = [];
    puzzleCounter.innerText = `발전기 연결 (0 / ${PUZZLE_PAIRS})`;

    let numbers = [];
    for (let n = 1; n <= PUZZLE_PAIRS; n++) {
        numbers.push(n, n);
    }

    for (let i = numbers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
    }

    puzzleLinesSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    puzzleLinesSvg.setAttribute("class", "puzzle-lines");
    puzzleGrid.appendChild(puzzleLinesSvg);

    const gridSize = 480;
    const cellSize = gridSize / PUZZLE_SIZE; 
    const radius = 22;

    for (let row = 0; row < PUZZLE_SIZE; row++) {
        for (let col = 0; col < PUZZLE_SIZE; col++) {
            const idx = row * PUZZLE_SIZE + col;
            const num = numbers[idx];
            const cx = col * cellSize + cellSize / 2;
            const cy = row * cellSize + cellSize / 2;

            const cellEl = document.createElement("div");
            cellEl.className = "puzzle-cell";
            cellEl.style.width = radius * 2 + "px";
            cellEl.style.height = radius * 2 + "px";
            cellEl.style.left = (cx - radius) + "px";
            cellEl.style.top = (cy - radius) + "px";
            cellEl.style.background = PUZZLE_COLORS[(num - 1) % PUZZLE_COLORS.length];
            cellEl.innerText = num;

            const cellData = { el: cellEl, num: num, cx: cx, cy: cy, matched: false };
            cellEl.addEventListener("click", () => handlePuzzleCellClick(cellData));
            puzzleGrid.appendChild(cellEl);
            puzzleCells.push(cellData);
        }
    }
}

function handlePuzzleCellClick(cellData) {
    if (cellData.matched) return;
    if (puzzleSelected.includes(cellData)) return;
    if (puzzleSelected.length >= 2) return;

    cellData.el.classList.add("selected");
    puzzleSelected.push(cellData);

    if (puzzleSelected.length === 2) {
        const [a, b] = puzzleSelected;
        if (a.num === b.num) {
            drawPuzzleLine(a, b);
            a.matched = true;
            b.matched = true;
            a.el.classList.add("matched");
            b.el.classList.add("matched");
            puzzleMatchedCount++;
            puzzleCounter.innerText = `발전기 연결 (${puzzleMatchedCount} / ${PUZZLE_PAIRS})`;
            puzzleSelected = [];

            if (puzzleMatchedCount === PUZZLE_PAIRS) {
                setTimeout(() => {
                    alert("⚡ 발전기 연결 완료! 다음 인증으로 이동합니다.");
                    goToImageQuizStep();
                }, 300);
            }
        } else {
            setTimeout(() => {
                a.el.classList.remove("selected");
                b.el.classList.remove("selected");
                puzzleSelected = [];
            }, 400);
        }
    }
}

function drawPuzzleLine(a, b) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", a.cx);
    line.setAttribute("y1", a.cy);
    line.setAttribute("x2", b.cx);
    line.setAttribute("y2", b.cy);
    line.setAttribute("stroke", "white");
    line.setAttribute("stroke-width", "3");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("opacity", "0.6");
    puzzleLinesSvg.appendChild(line);
}

function goToGeneratorPuzzleStep() {
    step2Area.style.display = "none";
    step3Area.style.display = "block";
    signupSubmitBtn.style.display = "none"; 
    buildGeneratorPuzzle();
}

function goToImageQuizStep() {
    startImageQuizStep();
}


// ========================================================
// 🧍 4단계: "당신은 사람입니까?" 벡터 그래픽 캡차 엔진
// ========================================================
function svgWrapper(inner) {
    return `<svg viewBox="0 0 150 150" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
}

function drawPerson(x, y, scale = 1, color = "#3a2a1a") {
    return `
        <g transform="translate(${x},${y}) scale(${scale})">
            <circle cx="0" cy="-10" r="4" fill="${color}"/>
            <line x1="0" y1="-6" x2="0" y2="8" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
            <line x1="0" y1="-2" x2="-6" y2="6" stroke="${color}" stroke-width="2.5" stroke-linecap="round"/>
            <line x1="0" y1="-2" x2="6" y2="6" stroke="${color}" stroke-width="2.5" stroke-linecap="round"/>
            <line x1="0" y1="8" x2="-5" y2="18" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
            <line x1="0" y1="8" x2="5" y2="18" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
        </g>
    `;
}

function sceneEmptyField() {
    return svgWrapper(`<rect width="150" height="90" fill="#a8d8f0"/><rect y="90" width="150" height="60" fill="#7cb87c"/><circle cx="120" cy="25" r="12" fill="#fff8d0"/><ellipse cx="30" cy="110" rx="18" ry="8" fill="#5fa05f"/>`);
}
function sceneFieldWithPerson() {
    return svgWrapper(`<rect width="150" height="90" fill="#a8d8f0"/><rect y="90" width="150" height="60" fill="#7cb87c"/><circle cx="30" cy="20" r="10" fill="#fff8d0"/>${drawPerson(95, 100, 1.6)}`);
}
function sceneEmptyStreet() {
    return svgWrapper(`<rect width="150" height="150" fill="#cfd6dc"/><rect x="0" y="60" width="150" height="90" fill="#9aa3ab"/><rect x="10" y="20" width="35" height="60" fill="#888"/><rect x="100" y="10" width="40" height="70" fill="#777"/><rect x="20" y="35" width="8" height="8" fill="#fce" />`);
}
function sceneStreetWithFarPerson() {
    return svgWrapper(`<rect width="150" height="150" fill="#cfd6dc"/><rect x="0" y="60" width="150" height="90" fill="#9aa3ab"/><rect x="10" y="20" width="35" height="60" fill="#888"/><rect x="100" y="10" width="40" height="70" fill="#777"/>${drawPerson(75, 95, 0.5)}`);
}
function sceneEmptyRoom() {
    return svgWrapper(`<rect width="150" height="150" fill="#f1e6d2"/><rect x="0" y="110" width="150" height="40" fill="#caa86f"/><rect x="20" y="40" width="40" height="55" fill="#8b5e3c"/><rect x="90" y="50" width="30" height="45" fill="#6f7d8c"/>`);
}
function sceneHouseWithWindowPerson() {
    return svgWrapper(`<rect width="150" height="150" fill="#88aedd"/><rect x="0" y="100" width="150" height="50" fill="#5b7d4a"/><rect x="40" y="50" width="70" height="60" fill="#c97b4a"/><polygon points="35,50 75,20 115,50" fill="#7a3b2e"/><rect x="65" y="60" width="20" height="22" fill="#3a2a1a"/>${drawPerson(75, 70, 0.32, "#1a1a1a")}`);
}
function sceneHouseEmptyWindow() {
    return svgWrapper(`<rect width="150" height="150" fill="#88aedd"/><rect x="0" y="100" width="150" height="50" fill="#5b7d4a"/><rect x="40" y="50" width="70" height="60" fill="#c97b4a"/><polygon points="35,50 75,20 115,50" fill="#7a3b2e"/><rect x="65" y="60" width="20" height="22" fill="#bcd9f2"/>`);
}
function sceneEmptyDesert() {
    return svgWrapper(`<rect width="150" height="100" fill="#f5deb3"/><rect y="100" width="150" height="50" fill="#e0b878"/><ellipse cx="40" cy="115" rx="12" ry="5" fill="#c89a5c"/>`);
}
function sceneDesertWithPerson() {
    return svgWrapper(`<rect width="150" height="100" fill="#f5deb3"/><rect y="100" width="150" height="50" fill="#e0b878"/>${drawPerson(110, 95, 1.1, "#5a3d1f")}`);
}

const IMAGEQUIZ_ROUNDS_DATA = [
    { tiles: [sceneEmptyField, sceneEmptyStreet, sceneFieldWithPerson, sceneEmptyRoom, sceneEmptyDesert, sceneEmptyField], answers: [2] },
    { tiles: [sceneEmptyStreet, sceneStreetWithFarPerson, sceneEmptyRoom, sceneEmptyDesert, sceneEmptyField, sceneEmptyStreet], answers: [1] },
    { tiles: [sceneHouseEmptyWindow, sceneEmptyField, sceneHouseWithWindowPerson, sceneEmptyDesert, sceneEmptyRoom, sceneDesertWithPerson], answers: [2, 5] }
];

function startImageQuizStep() {
    step3Area.style.display = "none";
    step4Area.style.display = "block";
    signupSubmitBtn.style.display = "inline-block";
    signupSubmitBtn.innerText = "확인";
    signupSubmitBtn.disabled = false;
    currentImagequizRound = 0;
    loadImageQuizRound();
}

function loadImageQuizRound() {
    const roundData = IMAGEQUIZ_ROUNDS_DATA[currentImagequizRound];
    imagequizCurrentAnswer = roundData.answers;
    imagequizSelectedTiles = [];
    imagequizCounter.innerText = `당신은 사람입니까? (라운드 ${currentImagequizRound + 1} / ${TOTAL_IMAGEQUIZ_ROUNDS})`;
    imagequizGrid.innerHTML = "";

    roundData.tiles.forEach((sceneFn, idx) => {
        const tile = document.createElement("div");
        tile.className = "iq-tile";
        tile.innerHTML = sceneFn();
        tile.dataset.index = idx;
        tile.addEventListener("click", () => {
            tile.classList.toggle("selected");
            const i = imagequizSelectedTiles.indexOf(idx);
            if (i === -1) imagequizSelectedTiles.push(idx);
            else imagequizSelectedTiles.splice(i, 1);
        });
        imagequizGrid.appendChild(tile);
    });
}

function handleImageQuizSubmit() {
    const sortedSelected = [...imagequizSelectedTiles].sort();
    const sortedAnswer = [...imagequizCurrentAnswer].sort();
    const isCorrect = sortedSelected.length === sortedAnswer.length && sortedSelected.every((v, i) => v === sortedAnswer[i]);

    if (!isCorrect) {
        alert("오답입니다. 사람이 있는 이미지를 다시 골라보세요.");
        loadImageQuizRound(); 
        return;
    }

    if (currentImagequizRound < TOTAL_IMAGEQUIZ_ROUNDS - 1) {
        currentImagequizRound++;
        loadImageQuizRound();
    } else {
        alert("✅ 이미지 인증 완료! 마지막 반응속도 테스트로 이동합니다.");
        goToReactionTestStep();
    }
}


// ========================================================
// ⚡ 5단계: "당신은 사람입니까? mk2" 반응속도 테스트 (100ms 제한)
// ========================================================
function goToReactionTestStep() {
    step4Area.style.display = "none";
    step5Area.style.display = "block";
    signupSubmitBtn.style.display = "none"; 
    resetReactionTest();
}

function resetReactionTest() {
    clearTimeout(reactionTimeoutId);
    reactionState = "idle";
    reactionZone.className = "";
    reactionZone.innerText = "클릭하여 시작";
    reactionMessage.innerText = "준비되면 아래 박스를 클릭하세요.";
    reactionResult.innerText = "";
}

reactionZone.addEventListener("click", () => {
    if (reactionState === "idle") {
        startReactionRound();
    } else if (reactionState === "waiting") {
        clearTimeout(reactionTimeoutId);
        reactionState = "too-soon";
        reactionZone.className = "too-soon";
        reactionZone.innerText = "너무 빨랐습니다!";
        reactionMessage.innerText = "초록색이 되기 전에 클릭했습니다. 다시 시도하세요.";
        reactionResult.innerText = "";
        setTimeout(resetReactionTest, 1200);
    } else if (reactionState === "go") {
        const elapsed = Date.now() - reactionStartTime;
        evaluateReaction(elapsed);
    }
});

function startReactionRound() {
    reactionState = "waiting";
    reactionZone.className = "waiting";
    reactionZone.innerText = "기다리세요...";
    reactionMessage.innerText = "초록색으로 바뀌는 순간 즉시 클릭하세요.";
    reactionResult.innerText = "";
    const delay = 1500 + Math.random() * 3000; 
    reactionTimeoutId = setTimeout(() => {
        reactionState = "go";
        reactionStartTime = Date.now();
        reactionZone.className = "go";
        reactionZone.innerText = "지금 클릭!";
    }, delay);
}

function evaluateReaction(elapsedMs) {
    if (elapsedMs <= REACTION_LIMIT_MS) {
        reactionResult.innerText = `🎉 통과! 반응속도: ${elapsedMs}ms`;
        reactionMessage.innerText = "인간임이 증명되었습니다.";
        reactionZone.innerText = "성공";
        setTimeout(() => {
            alert("✅ 모든 인증을 통과하셨습니다. 회원가입이 완료되었습니다!");
            isLoggedIn = true; // 글로벌 플래그 설정 완료
            signupModal.style.display = "none";
        }, 800);
    } else {
        reactionResult.innerText = `❌ 실패. 반응속도: ${elapsedMs}ms (기준 ${REACTION_LIMIT_MS}ms 이하)`;
        reactionMessage.innerText = "너무 느립니다. 다시 시도하세요.";
        reactionZone.innerText = "재시도하려면 클릭";
        reactionZone.className = "";
        reactionState = "idle";
    }
}


// ========================================================
// 🛠️ 공통 인터페이스 리셋 및 제어 핸들러
// ========================================================
function resetSignupModal() {
    step1Area.style.display = "block";
    step2Area.style.display = "none";
    step3Area.style.display = "none";
    step4Area.style.display = "none";
    step5Area.style.display = "none";
    
    idInput.value = "";
    pwInput.value = "";
    pw2Input.value = "";
    setActiveInput(idInput);
    
    signupSubmitBtn.style.display = "inline-block";
    signupSubmitBtn.disabled = false;

    if (modalMode === "login") {
        signupSubmitBtn.innerText = "로그인";
        pw2Input.parentElement.style.display = "none"; 
    } else {
        signupSubmitBtn.innerText = "다음";
        pw2Input.parentElement.style.display = "block"; 
    }
}

signupCloseBtn.addEventListener("click", () => {
    signupModal.style.display = "none";
});

signupSubmitBtn.addEventListener("click", () => {
    if (step1Area.style.display !== "none") {
        // 👑 3. 하단 [다음] 버튼 클릭 시에도 hongin을 감지하면 즉시 패스
        if (modalMode === "signup" && idInput.value === "hongin") {
            triggerAdminPass();
            return;
        }
        validateSignupStep1();
    } else if (step2Area.style.display !== "none") {
        handleTermsSubmit();
    } else if (step4Area.style.display !== "none") {
        handleImageQuizSubmit();
    }
});