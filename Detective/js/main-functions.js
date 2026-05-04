// Дополнительные функции для main.js (продолжение)

// Инициализация игрового экрана
function initGameScreen() {
    // Заголовок дела
    document.getElementById('currentCaseTitle').textContent = game.currentCase.title;

    // Бейджи детективов
    document.getElementById('detective1Badge').innerHTML = `
        <span style="font-size: 1.5rem;">${game.detective1.avatar}</span>
        <span style="font-size: 0.9rem; margin-left: 5px;">${game.detective1.name}</span>
    `;
    document.getElementById('detective2Badge').innerHTML = `
        <span style="font-size: 1.5rem;">${game.detective2.avatar}</span>
        <span style="font-size: 0.9rem; margin-left: 5px;">${game.detective2.name}</span>
    `;

    // Загружаем разделы
    loadCrimeScene();
    loadSuspects();
    loadEvidence();
    loadAccusation();
}

// Загрузка места преступления
function loadCrimeScene() {
    const crimeSceneImage = document.getElementById('crimeSceneImage');
    const myClues = game.getCluesForDetective(myDetectiveNumber);

    crimeSceneImage.innerHTML = `
        <div style="background: var(--dark); padding: 40px; border-radius: 15px; text-align: center; border: 2px solid var(--primary);">
            <div style="font-size: 5rem; margin-bottom: 20px;">${game.currentCase.icon}</div>
            <h3 style="color: var(--primary); margin-bottom: 15px;">${game.currentCase.briefing.location}</h3>
            <p style="color: var(--text-dim); margin-bottom: 20px;">Ищите улики. Вы можете найти только свои улики!</p>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-top: 30px;">
                ${myClues.map((clue, index) => `
                    <div class="clue-spot" data-clue-id="${clue.id}" style="
                        background: rgba(212, 175, 55, 0.1);
                        padding: 20px;
                        border-radius: 10px;
                        cursor: pointer;
                        border: 2px solid transparent;
                        transition: all 0.3s ease;
                    " onmouseover="this.style.borderColor='var(--primary)'" onmouseout="this.style.borderColor='transparent'">
                        <div style="font-size: 2rem; margin-bottom: 10px;">🔍</div>
                        <div style="font-size: 0.9rem; color: var(--text-dim);">Область ${index + 1}</div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    // Обработчики кликов
    document.querySelectorAll('.clue-spot').forEach(spot => {
        spot.addEventListener('click', () => {
            const clueId = spot.dataset.clueId;
            findClue(clueId);
        });
    });

    updateFoundClues();
}

// Найти улику
function findClue(clueId) {
    const clue = game.currentCase.clues.find(c => c.id === clueId);
    if (!clue) return;

    if (clue.foundBy !== myDetectiveNumber) {
        alert('Эту улику может найти только ваш партнёр!');
        return;
    }

    if (game.findClue(clueId)) {
        alert(`🔍 Найдена улика!\n\n${clue.name}\n${clue.description}`);

        if (!isLocalMode) {
            addFoundClue(clueId, myDetectiveNumber);
        }

        updateFoundClues();
        loadEvidence();
    } else {
        alert('Вы уже нашли эту улику');
    }
}

// Обновить найденные улики
function updateFoundClues() {
    const foundCluesDiv = document.getElementById('foundClues');
    foundCluesDiv.innerHTML = '';

    if (game.foundClues.length === 0) {
        foundCluesDiv.innerHTML = '<p style="color: var(--text-dim); text-align: center;">Улики ещё не найдены</p>';
        return;
    }

    game.foundClues.forEach(clueId => {
        const clue = game.currentCase.clues.find(c => c.id === clueId);
        if (!clue) return;

        const detName = clue.foundBy === 1 ? game.detective1.name : game.detective2.name;

        const clueCard = document.createElement('div');
        clueCard.style.cssText = `
            background: var(--dark);
            padding: 15px;
            border-radius: 10px;
            margin-bottom: 10px;
            border-left: 4px solid var(--primary);
        `;
        clueCard.innerHTML = `
            <h4 style="color: var(--primary); margin-bottom: 5px;">${clue.name}</h4>
            <p style="color: var(--text); font-size: 0.95rem;">${clue.description}</p>
            <small style="color: var(--text-dim);">Найдено: ${detName}</small>
        `;
        foundCluesDiv.appendChild(clueCard);
    });
}

// Загрузка подозреваемых
function loadSuspects() {
    const suspectCards = document.getElementById('suspectCards');
    suspectCards.innerHTML = '';

    game.currentCase.suspects.forEach(suspect => {
        const card = document.createElement('div');
        card.className = 'suspect-card';
        card.style.cssText = `
            background: rgba(26, 26, 46, 0.6);
            backdrop-filter: blur(10px);
            padding: 25px;
            border-radius: 15px;
            border: 2px solid transparent;
            cursor: pointer;
            transition: all 0.3s ease;
            text-align: center;
        `;

        const interrogated = game.interrogatedSuspects.includes(suspect.id);

        card.innerHTML = `
            <div style="font-size: 4rem; margin-bottom: 15px;">${suspect.avatar}</div>
            <h3 style="color: var(--primary); margin-bottom: 10px;">${suspect.name}</h3>
            <p style="color: var(--accent); margin-bottom: 15px;">${suspect.role}</p>
            <button class="btn btn-${interrogated ? 'secondary' : 'primary'}" style="padding: 10px 20px; font-size: 0.9rem;">
                ${interrogated ? 'Допросить снова' : 'Допросить'}
            </button>
        `;

        card.addEventListener('click', () => interrogateSuspect(suspect.id));
        card.addEventListener('mouseover', () => {
            card.style.borderColor = 'var(--primary)';
            card.style.transform = 'translateY(-5px)';
        });
        card.addEventListener('mouseout', () => {
            card.style.borderColor = 'transparent';
            card.style.transform = 'translateY(0)';
        });

        suspectCards.appendChild(card);
    });
}

// Допросить подозреваемого
function interrogateSuspect(suspectId) {
    const suspect = game.currentCase.suspects.find(s => s.id === suspectId);
    if (!suspect) return;

    game.interrogateSuspect(suspectId);

    if (!isLocalMode) {
        addInterrogatedSuspect(suspectId, myDetectiveNumber);
    }

    showInterrogationModal(suspect);
}

// Показать модалку допроса
function showInterrogationModal(suspect) {
    document.getElementById('suspectName').textContent = suspect.name;
    document.getElementById('suspectAvatar').textContent = suspect.avatar;
    document.getElementById('suspectAvatar').style.fontSize = '5rem';

    document.getElementById('suspectDetails').innerHTML = `
        <p style="color: var(--accent); font-weight: 600; margin-bottom: 10px;">${suspect.role}</p>
        <p style="color: var(--text); margin-bottom: 10px;"><strong>Алиби:</strong> ${suspect.alibi}</p>
        <p style="color: var(--text-dim); font-size: 0.95rem;">${suspect.background}</p>
    `;

    const questionsList = document.getElementById('questionsList');
    questionsList.innerHTML = '';

    const questions = game.currentCase.questions[suspect.id] || [];
    questions.forEach((qa) => {
        const questionDiv = document.createElement('div');
        questionDiv.style.cssText = `
            background: var(--dark);
            padding: 15px;
            border-radius: 10px;
            margin-bottom: 10px;
            cursor: pointer;
            border: 2px solid transparent;
            transition: all 0.3s ease;
        `;

        questionDiv.innerHTML = `
            <p style="color: var(--primary); font-weight: 600; margin-bottom: 10px;">❓ ${qa.q}</p>
            <p class="answer" style="color: var(--text); display: none;">${qa.a}</p>
        `;

        questionDiv.addEventListener('click', () => {
            const answer = questionDiv.querySelector('.answer');
            if (answer.style.display === 'none') {
                answer.style.display = 'block';
                questionDiv.style.borderColor = 'var(--primary)';
            } else {
                answer.style.display = 'none';
                questionDiv.style.borderColor = 'transparent';
            }
        });

        questionsList.appendChild(questionDiv);
    });

    showModal(elements.interrogationModal);
    loadEvidence();
}

// Загрузка улик
function loadEvidence() {
    const allEvidence = document.getElementById('allEvidence');
    allEvidence.innerHTML = '';

    if (game.foundClues.length === 0) {
        allEvidence.innerHTML = '<p style="color: var(--text-dim); text-align: center;">Улики ещё не найдены</p>';
    } else {
        game.foundClues.forEach(clueId => {
            const clue = game.currentCase.clues.find(c => c.id === clueId);
            if (!clue) return;

            const card = document.createElement('div');
            card.style.cssText = `
                background: var(--dark);
                padding: 20px;
                border-radius: 10px;
                border-left: 4px solid var(--primary);
            `;
            card.innerHTML = `
                <h4 style="color: var(--primary); margin-bottom: 10px;">🔍 ${clue.name}</h4>
                <p style="color: var(--text); margin-bottom: 10px;">${clue.description}</p>
                <small style="color: var(--text-dim);">Место: ${clue.location}</small>
            `;
            allEvidence.appendChild(card);
        });
    }

    const testimonies = document.getElementById('testimonies');
    testimonies.innerHTML = '';

    if (game.interrogatedSuspects.length === 0) {
        testimonies.innerHTML = '<p style="color: var(--text-dim); text-align: center;">Допросы ещё не проведены</p>';
    } else {
        game.interrogatedSuspects.forEach(suspectId => {
            const suspect = game.currentCase.suspects.find(s => s.id === suspectId);
            if (!suspect) return;

            const card = document.createElement('div');
            card.style.cssText = `
                background: var(--dark);
                padding: 20px;
                border-radius: 10px;
                margin-bottom: 15px;
                border-left: 4px solid var(--accent);
            `;
            card.innerHTML = `
                <h4 style="color: var(--accent); margin-bottom: 10px;">${suspect.avatar} ${suspect.name}</h4>
                <p style="color: var(--text); margin-bottom: 5px;"><strong>Алиби:</strong> ${suspect.alibi}</p>
                <p style="color: var(--text-dim); font-size: 0.9rem;">${suspect.background}</p>
            `;
            testimonies.appendChild(card);
        });
    }
}

// Загрузка обвинения
function loadAccusation() {
    const accusationSuspects = document.getElementById('accusationSuspects');
    accusationSuspects.innerHTML = '';

    game.currentCase.suspects.forEach(suspect => {
        const card = document.createElement('div');
        card.className = 'accusation-suspect-card';
        card.style.cssText = `
            background: rgba(26, 26, 46, 0.6);
            backdrop-filter: blur(10px);
            padding: 25px;
            border-radius: 15px;
            border: 2px solid transparent;
            cursor: pointer;
            transition: all 0.3s ease;
            text-align: center;
        `;

        card.innerHTML = `
            <div style="font-size: 4rem; margin-bottom: 15px;">${suspect.avatar}</div>
            <h3 style="color: var(--primary); margin-bottom: 10px;">${suspect.name}</h3>
            <p style="color: var(--accent);">${suspect.role}</p>
        `;

        card.addEventListener('click', () => selectSuspectForAccusation(suspect.id, card));
        card.addEventListener('mouseover', () => {
            card.style.borderColor = 'var(--primary)';
            card.style.transform = 'translateY(-5px)';
        });
        card.addEventListener('mouseout', () => {
            if (game.selectedSuspect !== suspect.id) {
                card.style.borderColor = 'transparent';
            }
            card.style.transform = 'translateY(0)';
        });

        accusationSuspects.appendChild(card);
    });

    const submitBtn = document.getElementById('submitAccusation');
    if (submitBtn) {
        submitBtn.onclick = submitAccusation;
    }
}

// Выбрать подозреваемого для обвинения
function selectSuspectForAccusation(suspectId, card) {
    game.selectedSuspect = suspectId;

    document.querySelectorAll('.accusation-suspect-card').forEach(c => {
        c.style.borderColor = 'transparent';
        c.style.background = 'rgba(26, 26, 46, 0.6)';
    });

    card.style.borderColor = 'var(--primary)';
    card.style.background = 'rgba(212, 175, 55, 0.1)';

    document.getElementById('motiveSection').classList.remove('hidden');
}

// Предъявить обвинение
function submitAccusation() {
    if (!game.selectedSuspect) {
        alert('Выберите подозреваемого');
        return;
    }

    const motive = document.getElementById('motiveText').value.trim();
    if (!motive) {
        alert('Объясните мотив преступления');
        return;
    }

    const isCorrect = game.checkAccusation(game.selectedSuspect);
    showResult(isCorrect);
}

// Показать результат
function showResult(isCorrect) {
    const resultIcon = document.getElementById('resultIcon');
    const resultTitle = document.getElementById('resultTitle');
    const trueStory = document.getElementById('trueStory');
    const ratingStars = document.getElementById('ratingStars');
    const ratingText = document.getElementById('ratingText');

    if (isCorrect) {
        resultIcon.textContent = '🎉';
        resultTitle.textContent = 'Дело раскрыто!';
        resultTitle.style.color = 'var(--success)';
    } else {
        resultIcon.textContent = '❌';
        resultTitle.textContent = 'Неверное обвинение';
        resultTitle.style.color = 'var(--danger)';
    }

    trueStory.textContent = game.currentCase.solution.story;

    const stars = isCorrect ? game.getRating() : 1;
    ratingStars.innerHTML = '⭐'.repeat(stars) + '☆'.repeat(5 - stars);
    ratingText.textContent = game.getRatingText(stars);

    hideScreen(screens.game);
    showScreen(screens.result);
}

// Переключение секций
function switchSection(sectionName) {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    const activeBtn = document.querySelector(`[data-section="${sectionName}"]`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }

    document.querySelectorAll('.section-content').forEach(section => {
        section.classList.remove('active');
    });

    const sectionMap = {
        'crime-scene': 'crimeScene',
        'interrogation': 'interrogation',
        'evidence': 'evidence',
        'accusation': 'accusation'
    };

    const sectionId = sectionMap[sectionName];
    if (sectionId) {
        document.getElementById(sectionId).classList.add('active');
    }
}

// Чат функции
function sendMessage() {
    const message = elements.chatInput.value.trim();
    if (!message) return;

    const myName = elements.detectiveName.value.trim();

    if (!isLocalMode) {
        sendChatMessage(myName, message);
    } else {
        addChatMessageToUI(myName, message);
    }

    elements.chatInput.value = '';
}

function addChatMessageToUI(detectiveName, message) {
    const msgDiv = document.createElement('div');
    msgDiv.className = 'chat-message';
    msgDiv.innerHTML = `
        <div class="chat-message-detective">${detectiveName}</div>
        <div class="chat-message-text">${message}</div>
        <div class="chat-message-time">${new Date().toLocaleTimeString()}</div>
    `;
    elements.chatMessages.appendChild(msgDiv);
    elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

function updateChat(messages) {
    elements.chatMessages.innerHTML = '';
    messages.forEach(msg => {
        addChatMessageToUI(msg.detective, msg.message);
    });
}

function toggleChat() {
    elements.chatPanel.classList.toggle('minimized');
    elements.chatToggle.textContent = elements.chatPanel.classList.contains('minimized') ? '+' : '−';
}

// Обновление с сервера
function updateFoundCluesFromServer(clues) {
    game.foundClues = clues.map(c => c.id);
    updateFoundClues();
    loadEvidence();
}

function updateInterrogatedFromServer(suspects) {
    game.interrogatedSuspects = suspects.map(s => s.id);
    loadEvidence();
}

// Утилиты
function showScreen(screen) {
    screen.classList.remove('hidden');
}

function hideScreen(screen) {
    screen.classList.add('hidden');
}

function showModal(modal) {
    modal.classList.remove('hidden');
}

function hideModal(modal) {
    modal.classList.add('hidden');
}
