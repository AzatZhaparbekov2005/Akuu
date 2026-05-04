// Главный скрипт управления UI (мультиплеер версия)

console.log('Detective game loaded - Multiplayer version');

// Элементы DOM
const screens = {
    loader: document.getElementById('loader'),
    mainMenu: document.getElementById('mainMenu'),
    waiting: document.getElementById('waitingScreen'),
    caseSelection: document.getElementById('caseSelectionScreen'),
    briefing: document.getElementById('briefingScreen'),
    game: document.getElementById('gameScreen'),
    result: document.getElementById('resultScreen')
};

const elements = {
    detectiveName: document.getElementById('detectiveName'),
    avatarDisplay: document.getElementById('avatarDisplay'),
    changeAvatarBtn: document.getElementById('changeAvatarBtn'),
    roomCodeInput: document.getElementById('roomCodeInput'),
    createRoomBtn: document.getElementById('createRoomBtn'),
    joinRoomBtn: document.getElementById('joinRoomBtn'),
    avatarModal: document.getElementById('avatarModal'),
    avatarGrid: document.getElementById('avatarGrid'),
    interrogationModal: document.getElementById('interrogationModal'),
    chatPanel: document.getElementById('chatPanel'),
    chatMessages: document.getElementById('chatMessages'),
    chatInput: document.getElementById('chatInput'),
    sendChatBtn: document.getElementById('sendChatBtn'),
    chatToggle: document.getElementById('chatToggle')
};

let selectedCase = null;
let currentRoom = null;
let isDetective1 = false;
let myDetectiveNumber = 0;
let partnerDetective = null;
let isLocalMode = true;

// Инициализация
window.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded');

    initFirebase();

    // Симуляция загрузки
    setTimeout(() => {
        hideScreen(screens.loader);
        showScreen(screens.mainMenu);
    }, 2000);

    // Загрузка аватаров
    loadAvatars();

    // Обработчики
    setupEventListeners();
});

// Загрузка аватаров
function loadAvatars() {
    elements.avatarGrid.innerHTML = '';

    DETECTIVE_AVATARS.forEach(avatar => {
        const option = document.createElement('div');
        option.className = 'avatar-option';
        option.textContent = avatar;
        option.dataset.avatar = avatar;

        option.addEventListener('click', () => selectAvatar(avatar));
        elements.avatarGrid.appendChild(option);
    });
}

// Выбор аватара
function selectAvatar(avatar) {
    document.querySelectorAll('.avatar-option').forEach(opt => {
        opt.classList.remove('selected');
    });

    const option = document.querySelector(`[data-avatar="${avatar}"]`);
    if (option) {
        option.classList.add('selected');
    }

    elements.avatarDisplay.textContent = avatar;

    setTimeout(() => {
        hideModal(elements.avatarModal);
    }, 300);
}

// Установка обработчиков
function setupEventListeners() {
    // Кнопка выбора аватара
    elements.changeAvatarBtn.addEventListener('click', () => {
        showModal(elements.avatarModal);
    });

    // Создать комнату
    elements.createRoomBtn.addEventListener('click', handleCreateRoom);

    // Присоединиться к комнате
    elements.joinRoomBtn.addEventListener('click', handleJoinRoom);

    // Отмена ожидания
    const cancelBtn = document.getElementById('cancelWaiting');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            leaveRoom();
            hideScreen(screens.waiting);
            showScreen(screens.mainMenu);
        });
    }

    // Начать расследование
    const startInvestigationBtn = document.getElementById('startInvestigation');
    if (startInvestigationBtn) {
        startInvestigationBtn.addEventListener('click', startInvestigation);
    }

    // Начать дело
    const startCaseBtn = document.getElementById('startCase');
    if (startCaseBtn) {
        startCaseBtn.addEventListener('click', startCase);
    }

    // Закрытие модалок
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', () => {
            hideModal(btn.closest('.modal'));
        });
    });

    // Клик вне модалки
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                hideModal(modal);
            }
        });
    });

    // Навигация
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const section = btn.dataset.section;
            switchSection(section);
        });
    });

    // Чат
    if (elements.sendChatBtn) {
        elements.sendChatBtn.addEventListener('click', sendMessage);
    }

    if (elements.chatInput) {
        elements.chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendMessage();
        });
    }

    if (elements.chatToggle) {
        elements.chatToggle.addEventListener('click', toggleChat);
    }

    // Результаты
    const newCaseBtn = document.getElementById('newCase');
    const backToMenuBtn = document.getElementById('backToMenu');

    if (newCaseBtn) {
        newCaseBtn.addEventListener('click', () => {
            leaveRoom();
            hideScreen(screens.result);
            showScreen(screens.mainMenu);
            selectedCase = null;
        });
    }

    if (backToMenuBtn) {
        backToMenuBtn.addEventListener('click', () => {
            leaveRoom();
            hideScreen(screens.result);
            showScreen(screens.mainMenu);
            selectedCase = null;
        });
    }
}

// Создать комнату
async function handleCreateRoom() {
    const name = elements.detectiveName.value.trim();
    const avatar = elements.avatarDisplay.textContent;

    if (!name) {
        alert('Введите ваше имя');
        return;
    }

    isDetective1 = true;
    myDetectiveNumber = 1;

    const result = await createRoom(name, avatar);
    currentRoom = result.roomCode;
    isLocalMode = result.local;

    // Показываем экран ожидания
    document.getElementById('displayRoomCode').textContent = currentRoom;
    document.getElementById('detective1WaitingAvatar').textContent = avatar;
    document.getElementById('detective1WaitingName').textContent = name;

    hideScreen(screens.mainMenu);
    showScreen(screens.waiting);

    if (isLocalMode) {
        // Локальный режим - всё равно ждём второго игрока
        // Не добавляем бота автоматически
    } else {
        // Ждём второго детектива
        listenToRoom((data) => {
            if (data.detective2) {
                partnerDetective = data.detective2;
                showCaseSelection();
            }
        });
    }
}

// Присоединиться к комнате
async function handleJoinRoom() {
    const roomCode = elements.roomCodeInput.value.trim().toUpperCase();
    const name = elements.detectiveName.value.trim();
    const avatar = elements.avatarDisplay.textContent;

    if (!name) {
        alert('Введите ваше имя');
        return;
    }

    if (!roomCode) {
        alert('Введите код комнаты');
        return;
    }

    isDetective1 = false;
    myDetectiveNumber = 2;

    const result = await joinRoom(roomCode, name, avatar);

    if (!result.success) {
        alert(result.error || 'Не удалось присоединиться');
        return;
    }

    currentRoom = roomCode;
    isLocalMode = result.local;

    if (isLocalMode) {
        partnerDetective = { name: 'Детектив 1', avatar: '🕵️' };
        hideScreen(screens.mainMenu);
        showCaseSelection();
    } else {
        // Ждём начала игры
        listenToRoom((data) => {
            if (data.detective1) {
                partnerDetective = data.detective1;
            }

            if (data.selectedCase) {
                selectedCase = data.selectedCase;
                showBriefing();
            }

            if (data.status === 'playing') {
                startCase();
            }

            // Обновляем чат
            if (data.messages) {
                updateChat(data.messages);
            }

            // Обновляем улики
            if (data.foundClues) {
                updateFoundCluesFromServer(data.foundClues);
            }

            // Обновляем допросы
            if (data.interrogatedSuspects) {
                updateInterrogatedFromServer(data.interrogatedSuspects);
            }
        });

        hideScreen(screens.mainMenu);
        showScreen(screens.waiting);
    }
}

// Показать выбор дела
function showCaseSelection() {
    const myInfo = isDetective1 ?
        { name: elements.detectiveName.value, avatar: elements.avatarDisplay.textContent } :
        { name: elements.detectiveName.value, avatar: elements.avatarDisplay.textContent };

    document.getElementById('detective1ReadyAvatar').textContent = isDetective1 ? myInfo.avatar : partnerDetective.avatar;
    document.getElementById('detective1ReadyName').textContent = isDetective1 ? myInfo.name : partnerDetective.name;
    document.getElementById('detective2ReadyAvatar').textContent = isDetective1 ? partnerDetective.avatar : myInfo.avatar;
    document.getElementById('detective2ReadyName').textContent = isDetective1 ? partnerDetective.name : myInfo.name;

    // Загружаем дела
    loadCases();

    hideScreen(screens.waiting);
    hideScreen(screens.mainMenu);
    showScreen(screens.caseSelection);
}

// Загрузка дел
function loadCases() {
    const casesGrid = document.getElementById('casesGrid');
    casesGrid.innerHTML = '';

    CASES.forEach(caseData => {
        const card = document.createElement('div');
        card.className = 'case-card';
        card.dataset.caseId = caseData.id;

        card.innerHTML = `
            <div class="case-icon">${caseData.icon}</div>
            <h4>${caseData.title}</h4>
            <p>${caseData.description}</p>
            <span class="case-difficulty ${caseData.difficulty}">${getDifficultyText(caseData.difficulty)}</span>
        `;

        card.addEventListener('click', () => selectCase(caseData.id));
        casesGrid.appendChild(card);
    });
}

function getDifficultyText(difficulty) {
    const texts = {
        easy: 'Легко',
        medium: 'Средне',
        hard: 'Сложно'
    };
    return texts[difficulty] || 'Средне';
}

// Выбор дела
function selectCase(caseId) {
    selectedCase = caseId;

    document.querySelectorAll('.case-card').forEach(card => {
        card.classList.remove('selected');
    });

    const card = document.querySelector(`[data-case-id="${caseId}"]`);
    if (card) {
        card.classList.add('selected');
    }

    // Только первый детектив может выбрать дело
    if (!isLocalMode && !isDetective1) {
        alert('Только создатель комнаты может выбрать дело');
        return;
    }

    if (!isLocalMode) {
        setSelectedCase(caseId);
    }
}

// Начать расследование
function startInvestigation() {
    if (!selectedCase) {
        alert('Выберите дело для расследования');
        return;
    }

    showBriefing();
}

// Показать брифинг
function showBriefing() {
    const caseData = CASES.find(c => c.id === selectedCase);
    if (!caseData) return;

    document.getElementById('caseTitle').textContent = caseData.title;
    document.getElementById('caseDescription').textContent = caseData.briefing.description;
    document.getElementById('caseLocation').textContent = caseData.briefing.location;
    document.getElementById('caseTime').textContent = caseData.briefing.time;

    // Список подозреваемых
    const suspectsList = document.getElementById('suspectsList');
    suspectsList.innerHTML = '';

    caseData.suspects.forEach(suspect => {
        const mini = document.createElement('div');
        mini.className = 'suspect-mini';
        mini.innerHTML = `
            <div class="suspect-mini-avatar">${suspect.avatar}</div>
            <div class="suspect-mini-name">${suspect.name}</div>
        `;
        suspectsList.appendChild(mini);
    });

    hideScreen(screens.caseSelection);
    hideScreen(screens.waiting);
    showScreen(screens.briefing);
}

// Начать дело
function startCase() {
    const myName = elements.detectiveName.value.trim();
    const myAvatar = elements.avatarDisplay.textContent;
    const partnerName = partnerDetective ? partnerDetective.name : 'Партнёр';
    const partnerAvatar = partnerDetective ? partnerDetective.avatar : '👮';

    // Инициализируем игру
    game = new DetectiveGame();

    if (isDetective1) {
        game.init(myName, myAvatar, partnerName, partnerAvatar, selectedCase);
    } else {
        game.init(partnerName, partnerAvatar, myName, myAvatar, selectedCase);
    }

    if (!isLocalMode) {
        startGame();
    }

    // Показываем игровой экран
    hideScreen(screens.briefing);
    showScreen(screens.game);

    // Инициализируем игровой интерфейс
    initGameScreen();
}

// Продолжение в следующем сообщении из-за ограничения размера...
