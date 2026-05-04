// Firebase конфигурация для мультиплеера (локальный режим)

let database = null;
let currentRoomRef = null;
let isFirebaseEnabled = false;

// Инициализация
function initFirebase() {
    isFirebaseEnabled = false;
    console.log('Работаем в локальном режиме (без Firebase)');
}

// Генерация кода комнаты
function generateRoomCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Создание комнаты
async function createRoom(detective1Name, detective1Avatar) {
    const roomCode = generateRoomCode();

    if (!isFirebaseEnabled) {
        // Локальный режим
        return { roomCode, local: true };
    }

    try {
        const roomRef = database.ref('detective_rooms/' + roomCode);
        await roomRef.set({
            created: Date.now(),
            detective1: {
                name: detective1Name,
                avatar: detective1Avatar,
                ready: false,
                joined: Date.now()
            },
            detective2: null,
            status: 'waiting',
            gameState: null,
            selectedCase: null,
            foundClues: [],
            interrogatedSuspects: [],
            messages: []
        });

        currentRoomRef = roomRef;
        return { roomCode, local: false };
    } catch (error) {
        console.error('Ошибка создания комнаты:', error);
        return { roomCode, local: true };
    }
}

// Присоединение к комнате
async function joinRoom(roomCode, detective2Name, detective2Avatar) {
    if (!isFirebaseEnabled) {
        return { success: true, local: true };
    }

    try {
        const roomRef = database.ref('detective_rooms/' + roomCode);
        const snapshot = await roomRef.once('value');

        if (!snapshot.exists()) {
            return { success: false, error: 'Комната не найдена' };
        }

        const roomData = snapshot.val();

        if (roomData.detective2) {
            return { success: false, error: 'Комната заполнена' };
        }

        await roomRef.child('detective2').set({
            name: detective2Name,
            avatar: detective2Avatar,
            ready: false,
            joined: Date.now()
        });

        await roomRef.update({ status: 'ready' });

        currentRoomRef = roomRef;
        return { success: true, local: false };
    } catch (error) {
        console.error('Ошибка присоединения:', error);
        return { success: true, local: true };
    }
}

// Обновление состояния игры
async function updateGameState(state) {
    if (!currentRoomRef) return;

    try {
        await currentRoomRef.child('gameState').set(state);
    } catch (error) {
        console.error('Ошибка обновления состояния:', error);
    }
}

// Добавить найденную улику
async function addFoundClue(clueId, detectiveNumber) {
    if (!currentRoomRef) return;

    try {
        const cluesRef = currentRoomRef.child('foundClues');
        const snapshot = await cluesRef.once('value');
        const clues = snapshot.val() || [];

        if (!clues.find(c => c.id === clueId)) {
            clues.push({ id: clueId, foundBy: detectiveNumber, timestamp: Date.now() });
            await cluesRef.set(clues);
        }
    } catch (error) {
        console.error('Ошибка добавления улики:', error);
    }
}

// Добавить допрошенного подозреваемого
async function addInterrogatedSuspect(suspectId, detectiveNumber) {
    if (!currentRoomRef) return;

    try {
        const suspectsRef = currentRoomRef.child('interrogatedSuspects');
        const snapshot = await suspectsRef.once('value');
        const suspects = snapshot.val() || [];

        if (!suspects.find(s => s.id === suspectId)) {
            suspects.push({ id: suspectId, interrogatedBy: detectiveNumber, timestamp: Date.now() });
            await suspectsRef.set(suspects);
        }
    } catch (error) {
        console.error('Ошибка добавления допроса:', error);
    }
}

// Отправить сообщение в чат
async function sendChatMessage(detectiveName, message) {
    if (!currentRoomRef) return;

    try {
        const messagesRef = currentRoomRef.child('messages');
        const snapshot = await messagesRef.once('value');
        const messages = snapshot.val() || [];

        messages.push({
            detective: detectiveName,
            message: message,
            timestamp: Date.now()
        });

        await messagesRef.set(messages);
    } catch (error) {
        console.error('Ошибка отправки сообщения:', error);
    }
}

// Установить выбранное дело
async function setSelectedCase(caseId) {
    if (!currentRoomRef) return;

    try {
        await currentRoomRef.update({ selectedCase: caseId });
    } catch (error) {
        console.error('Ошибка установки дела:', error);
    }
}

// Начать игру
async function startGame() {
    if (!currentRoomRef) return;

    try {
        await currentRoomRef.update({ status: 'playing' });
    } catch (error) {
        console.error('Ошибка начала игры:', error);
    }
}

// Слушатель изменений комнаты
function listenToRoom(callback) {
    if (!currentRoomRef) return;

    currentRoomRef.on('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
            callback(data);
        }
    });
}

// Отключение от комнаты
function leaveRoom() {
    if (currentRoomRef) {
        currentRoomRef.off();
        currentRoomRef = null;
    }
}
