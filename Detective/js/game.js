// Игровая логика детективной игры

class DetectiveGame {
    constructor() {
        this.currentCase = null;
        this.detective1 = { name: '', avatar: '🕵️' };
        this.detective2 = { name: '', avatar: '👮' };
        this.foundClues = [];
        this.interrogatedSuspects = [];
        this.selectedSuspect = null;
        this.gameStartTime = null;
    }

    // Инициализация игры
    init(detective1Name, detective1Avatar, detective2Name, detective2Avatar, caseId) {
        this.detective1 = { name: detective1Name, avatar: detective1Avatar };
        this.detective2 = { name: detective2Name, avatar: detective2Avatar };
        this.currentCase = CASES.find(c => c.id === caseId);
        this.foundClues = [];
        this.interrogatedSuspects = [];
        this.selectedSuspect = null;
        this.gameStartTime = Date.now();

        // Случайно распределяем улики между детективами
        this.distributeClues();
    }

    // Распределение улик между детективами
    distributeClues() {
        if (!this.currentCase) return;

        this.currentCase.clues.forEach(clue => {
            // 50% шанс для каждого детектива
            const detective = Math.random() > 0.5 ? 1 : 2;
            clue.foundBy = detective;
        });
    }

    // Получить улики для конкретного детектива
    getCluesForDetective(detectiveNumber) {
        if (!this.currentCase) return [];
        return this.currentCase.clues.filter(c => c.foundBy === detectiveNumber);
    }

    // Найти улику
    findClue(clueId) {
        if (this.foundClues.includes(clueId)) return false;
        this.foundClues.push(clueId);
        return true;
    }

    // Допросить подозреваемого
    interrogateSuspect(suspectId) {
        if (this.interrogatedSuspects.includes(suspectId)) return false;
        this.interrogatedSuspects.push(suspectId);
        return true;
    }

    // Проверить обвинение
    checkAccusation(suspectId) {
        if (!this.currentCase) return false;
        return this.currentCase.solution.guilty === suspectId;
    }

    // Получить рейтинг
    getRating() {
        const timeSpent = Math.floor((Date.now() - this.gameStartTime) / 1000 / 60); // минуты
        const cluesFound = this.foundClues.length;
        const totalClues = this.currentCase.clues.length;
        const suspectsInterrogated = this.interrogatedSuspects.length;

        let stars = 5;

        // Штраф за время
        if (timeSpent > 30) stars -= 1;
        if (timeSpent > 45) stars -= 1;

        // Бонус за улики
        if (cluesFound === totalClues) stars += 1;
        else if (cluesFound < totalClues / 2) stars -= 1;

        // Бонус за допросы
        if (suspectsInterrogated === this.currentCase.suspects.length) stars += 1;

        return Math.max(1, Math.min(5, stars));
    }

    // Получить текст рейтинга
    getRatingText(stars) {
        const texts = {
            1: 'Нужно больше практики',
            2: 'Неплохо для начинающих',
            3: 'Хорошая работа!',
            4: 'Отличное расследование!',
            5: 'Легендарные детективы!'
        };
        return texts[stars] || texts[3];
    }
}

// Глобальный объект игры
let game = null;
