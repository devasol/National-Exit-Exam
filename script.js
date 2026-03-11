document.addEventListener('DOMContentLoaded', () => {
    let questions = [];
    let currentQuestionIndex = 0;
    let userAnswers = {}; // To store user selections
    let timeLeft = 3 * 60 * 60; // 3 hours in seconds
    let timerInterval;

    // DOM Elements
    const timerDisplay = document.getElementById('exam-timer');
    const timerContainer = document.getElementById('timer-container');
    const questionText = document.getElementById('question-text');
    const optionsContainer = document.getElementById('options-container');
    const questionIdLabel = document.getElementById('question-id');
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const feedbackContainer = document.getElementById('feedback-container');
    const feedbackTitle = document.getElementById('feedback-title');
    const explanationText = document.getElementById('explanation-text');
    const quizSection = document.getElementById('quiz-section');
    const resultsSection = document.getElementById('results-section');
    const restartBtn = document.getElementById('restart-btn');
    const reviewBtn = document.getElementById('review-btn');
    const scorePercent = document.getElementById('score-percent');
    const totalQuestionsStat = document.getElementById('total-questions-stat');
    const correctAnswersStat = document.getElementById('correct-answers-stat');
    const resultEmoji = document.getElementById('result-emoji');
    const resultStatusTitle = document.getElementById('result-status-title');
    const resultMessage = document.getElementById('result-message');
    const navGrid = document.getElementById('nav-grid');
    const themeToggle = document.getElementById('theme-toggle');

    // Theme Management
    let isDark = localStorage.getItem('theme') === 'dark';
    if (isDark) document.body.setAttribute('data-theme', 'dark');

    themeToggle.addEventListener('click', () => {
        isDark = !isDark;
        document.body.setAttribute('data-theme', isDark ? 'dark' : 'light');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
    });

    // Fetch Quiz Data
    async function initQuiz() {
        try {
            const response = await fetch('data.json');
            questions = await response.json();
            
            setupNavGrid();
            updateDisplay();
        } catch (error) {
            console.error('Error loading questions:', error);
            questionText.innerText = 'Failed to load questions. Please check if data.json exists.';
        }
    }

    function setupNavGrid() {
        navGrid.innerHTML = '';
        questions.forEach((q, index) => {
            const item = document.createElement('div');
            item.className = 'nav-item';
            item.textContent = index + 1;
            item.title = `Question ${index + 1}`;
            item.onclick = () => jumpToQuestion(index);
            navGrid.appendChild(item);
        });
    }

    function updateDisplay() {
        const q = questions[currentQuestionIndex];
        if (!q) return;

        // Ensure quiz view is shown
        quizSection.classList.remove('hidden');
        resultsSection.classList.add('hidden');

        // Reset Card
        const card = document.getElementById('question-card');
        card.classList.remove('fade-in');
        void card.offsetWidth; // Trigger reflow
        card.classList.add('fade-in');

        // Update Text
        questionIdLabel.textContent = `Question ${q.id || (currentQuestionIndex + 1)}`;
        questionText.textContent = q.question;
        
        // Update Options
        optionsContainer.innerHTML = '';
        q.options.forEach((opt, idx) => {
            const btn = document.createElement('button');
            btn.className = 'option-btn';
            btn.innerHTML = `
                <span class="option-marker">${String.fromCharCode(65 + idx)}</span>
                <span class="option-content">${opt}</span>
            `;
            
            // Check if already answered
            if (userAnswers[currentQuestionIndex] !== undefined) {
                applyResultStyle(btn, idx, q.answer, userAnswers[currentQuestionIndex]);
                btn.disabled = true;
            } else {
                btn.onclick = () => handleChoice(idx);
            }
            
            optionsContainer.appendChild(btn);
        });

        // Show/Hide Feedback
        if (userAnswers[currentQuestionIndex] !== undefined) {
            showFeedback(q, userAnswers[currentQuestionIndex]);
        } else {
            feedbackContainer.classList.add('hidden');
        }

        // Navigation state
        prevBtn.disabled = currentQuestionIndex === 0;
        nextBtn.textContent = currentQuestionIndex === questions.length - 1 ? 'Finish Quiz' : 'Next Question';
        
        // Progress
        const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
        progressBar.style.width = `${progress}%`;
        progressText.textContent = `${currentQuestionIndex + 1} / ${questions.length}`;

        // Update Nav Grid
        updateNavGrid();
    }

    function handleChoice(choiceIdx) {
        const q = questions[currentQuestionIndex];
        userAnswers[currentQuestionIndex] = choiceIdx;
        
        // Disable all buttons and show correct/incorrect
        const buttons = optionsContainer.querySelectorAll('.option-btn');
        buttons.forEach((btn, idx) => {
            btn.disabled = true;
            applyResultStyle(btn, idx, q.answer, choiceIdx);
        });

        showFeedback(q, choiceIdx);
        updateNavGrid();
    }

    function applyResultStyle(btn, idx, correctIdx, userIdx) {
        if (idx === correctIdx) {
            btn.classList.add('correct');
        } else if (idx === userIdx) {
            btn.classList.add('incorrect');
        }
    }

    function showFeedback(question, userChoice) {
        feedbackContainer.classList.remove('hidden');
        const isCorrect = userChoice === question.answer;
        
        feedbackContainer.style.borderColor = isCorrect ? 'var(--accent)' : 'var(--danger)';
        feedbackTitle.textContent = isCorrect ? 'Excellent! That is correct.' : 'Not quite. The correct answer is ' + String.fromCharCode(65 + question.answer);
        feedbackTitle.style.color = isCorrect ? 'var(--accent)' : 'var(--danger)';
        
        explanationText.textContent = question.explanation;
    }

    function updateNavGrid() {
        const items = navGrid.querySelectorAll('.nav-item');
        items.forEach((item, idx) => {
            item.classList.remove('active', 'completed');
            if (idx === currentQuestionIndex) item.classList.add('active');
            if (userAnswers[idx] !== undefined) item.classList.add('completed');
        });
    }

    function jumpToQuestion(index) {
        currentQuestionIndex = index;
        updateDisplay();
    }

    function showFinalResults() {
        quizSection.classList.add('hidden');
        resultsSection.classList.remove('hidden');

        let correctCount = 0;
        Object.keys(userAnswers).forEach(idx => {
            if (userAnswers[idx] === questions[idx].answer) {
                correctCount++;
            }
        });

        const total = questions.length;
        const percent = Math.round((correctCount / total) * 100);

        scorePercent.textContent = `${percent}%`;
        totalQuestionsStat.textContent = total;
        correctAnswersStat.textContent = correctCount;

        // Personalized Message
        if (percent >= 90) {
            resultEmoji.textContent = '🏆';
            resultStatusTitle.textContent = 'Excellent Work!';
            resultMessage.textContent = 'You have a masterly command over the subject. You are fully prepared for the exit exam!';
        } else if (percent >= 70) {
            resultEmoji.textContent = '🌟';
            resultStatusTitle.textContent = 'Good Job!';
            resultMessage.textContent = 'You have a solid foundation. Just a little more review on the missed items and you will be perfect.';
        } else if (percent >= 50) {
            resultEmoji.textContent = '📚';
            resultStatusTitle.textContent = 'Keep Practicing!';
            resultMessage.textContent = 'You are on the right track, but you should spend more time reviewing the core concepts.';
        } else {
            resultEmoji.textContent = '💡';
            resultStatusTitle.textContent = 'Needs Improvement';
            resultMessage.textContent = 'Do not worry! Success is all about repetition. Review the explanations carefully and try again.';
        }
    }

    function restartQuiz() {
        userAnswers = {};
        currentQuestionIndex = 0;
        updateDisplay();
    }

    prevBtn.addEventListener('click', () => {
        if (currentQuestionIndex > 0) {
            currentQuestionIndex--;
            updateDisplay();
        }
    });

    nextBtn.addEventListener('click', () => {
        if (currentQuestionIndex < questions.length - 1) {
            currentQuestionIndex++;
            updateDisplay();
        } else {
            showFinalResults();
        }
    });

    restartBtn.addEventListener('click', restartQuiz);
    reviewBtn.addEventListener('click', () => {
        currentQuestionIndex = 0;
        updateDisplay();
    });

    function startTimer() {
        timerInterval = setInterval(() => {
            timeLeft--;
            
            const hours = Math.floor(timeLeft / 3600);
            const minutes = Math.floor((timeLeft % 3600) / 60);
            const seconds = timeLeft % 60;
            
            timerDisplay.textContent = 
                `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
            
            if (timeLeft <= 300) { // 5 minutes left
                timerContainer.classList.add('warning');
            }
            
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                showFinalResults();
                alert('Time is up! Your quiz has been submitted.');
            }
        }, 1000);
    }

    // Start
    initQuiz();
    startTimer();
});
