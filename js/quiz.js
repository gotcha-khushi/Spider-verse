const quizIntro = document.getElementById("quiz-intro");
const startButton = document.getElementById("quiz-start-button");
const quizGame = document.getElementById("quiz-game");
const quizStatus = document.getElementById("quiz-status");
const quizError = document.getElementById("quiz-error");
const quizErrorMessage = document.getElementById("quiz-error-message");
const retryButton = document.getElementById("quiz-retry-button");
const questionnaire = document.getElementById("quiz-questionnaire");
const progressLabel = document.getElementById("quiz-progress-label");
const progressPercent = document.getElementById("quiz-progress-percent");
const progressTrack = document.getElementById("quiz-progress-track");
const progressFill = document.getElementById("quiz-progress-fill");
const questionStep = document.getElementById("quiz-question-step");
const questionHeading = document.getElementById("quiz-question");
const optionsContainer = document.getElementById("quiz-options");
const resultPanel = document.getElementById("quiz-result");
const resultHeading = document.getElementById("quiz-result-name");
const resultImage = document.getElementById("quiz-result-image");
const resultDescription = document.getElementById("quiz-result-description");
const retakeButton = document.getElementById("quiz-retake-button");

const requiredElements = [
    quizIntro,
    startButton,
    quizGame,
    quizStatus,
    quizError,
    quizErrorMessage,
    retryButton,
    questionnaire,
    progressLabel,
    progressPercent,
    progressTrack,
    progressFill,
    questionStep,
    questionHeading,
    optionsContainer,
    resultPanel,
    resultHeading,
    resultImage,
    resultDescription,
    retakeButton
];

if (requiredElements.some((element) => !element)) {
    throw new Error("The quiz interface is missing required elements.");
}

const characterNames = {
    miles: "Miles Morales",
    gwen: "Gwen Stacy",
    hobie: "Hobie Brown",
    miguel: "Miguel O'Hara",
    pavitra: "Pavitra Prabhakar",
    "peter-b": "Peter B. Parker",
    silk: "Silk",
    noir: "Spider-Man Noir",
    peni: "Peni Parker"
};

let questions = [];
let characters = [];
let questionIndex = 0;
let selectedTraits = [];

const fetchQuizData = async () => {
    const baseUrl = import.meta.env.BASE_URL;
    const responses = await Promise.all([
        fetch(`${baseUrl}data/quiz.json`),
        fetch(`${baseUrl}data/quizchar.json`)
    ]);
    const failedResponse = responses.find((response) => !response.ok);
    if (failedResponse) {
        throw new Error(`Quiz data request failed (${failedResponse.status}).`);
    }

    const [questionData, characterData] = await Promise.all(
        responses.map((response) => response.json())
    );
    const validQuestions = Array.isArray(questionData?.questions) &&
        questionData.questions.length > 0 &&
        questionData.questions.every((question) =>
            typeof question.question === "string" &&
            Array.isArray(question.options) &&
            question.options.length === 4 &&
            question.options.every((option) =>
                typeof option.text === "string" &&
                Array.isArray(option.traits) &&
                option.traits.every((trait) => typeof trait === "string")
            )
        );
    const validCharacters = Array.isArray(characterData?.characters) &&
        characterData.characters.length > 0 &&
        characterData.characters.every((character) =>
            typeof character.id === "string" &&
            typeof character.image === "string" &&
            typeof character.description === "string" &&
            Array.isArray(character.traits) &&
            character.traits.every((trait) => typeof trait === "string")
        );

    if (!validQuestions || !validCharacters) {
        throw new Error("Quiz data has an invalid format.");
    }

    return {
        questions: questionData.questions,
        characters: characterData.characters
    };
};

const scrollToElement = (element) => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start"
    });
};

const updateProgress = (answeredCount) => {
    const percentage = Math.round((answeredCount / questions.length) * 100);
    progressLabel.textContent = answeredCount === questions.length
        ? "QUIZ COMPLETE"
        : `QUESTION ${questionIndex + 1} OF ${questions.length}`;
    progressPercent.textContent = `${percentage}% COMPLETE`;
    progressTrack.setAttribute("aria-valuemax", String(questions.length));
    progressTrack.setAttribute("aria-valuenow", String(answeredCount));
    progressFill.style.width = `${percentage}%`;
};

const renderQuestion = () => {
    const currentQuestion = questions[questionIndex];
    quizStatus.textContent = "";
    quizError.hidden = true;
    resultPanel.hidden = true;
    questionnaire.hidden = false;
    questionHeading.textContent = currentQuestion.question;
    questionStep.textContent = `QUESTION ${String(questionIndex + 1).padStart(2, "0")}`;
    updateProgress(selectedTraits.length);
    optionsContainer.replaceChildren();

    currentQuestion.options.forEach((option, optionIndex) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "home-btn home-btn-primary quiz-option";

        const letter = document.createElement("span");
        letter.className = "quiz-option-letter";
        letter.textContent = String.fromCharCode(65 + optionIndex);

        const text = document.createElement("span");
        text.className = "quiz-option-text";
        text.textContent = option.text.trim();

        button.append(letter, text);
        button.addEventListener("click", () => {
            selectedTraits.push(option.traits);
            questionIndex += 1;

            if (questionIndex === questions.length) {
                showResult();
                return;
            }

            renderQuestion();
            scrollToElement(questionnaire);
            questionHeading.focus({ preventScroll: true });
        });
        optionsContainer.append(button);
    });
};

const getBestMatch = () => {
    const traitCounts = new Map();
    selectedTraits.flat().forEach((trait) => {
        traitCounts.set(trait, (traitCounts.get(trait) ?? 0) + 1);
    });

    return characters.reduce((best, character) => {
        const score = character.traits.reduce(
            (total, trait) => total + (traitCounts.get(trait) ?? 0),
            0
        );
        return score > best.score ? { character, score } : best;
    }, { character: characters[0], score: -1 }).character;
};

const getCharacterName = (characterId) => characterNames[characterId] ??
    characterId
        .split(/[-_]/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");

const showResult = () => {
    const match = getBestMatch();
    updateProgress(questions.length);
    questionnaire.hidden = true;
    resultPanel.hidden = false;
    resultHeading.textContent = getCharacterName(match.id);
    resultImage.src = `${import.meta.env.BASE_URL}${match.image}`;
    resultImage.alt = `${resultHeading.textContent} character portrait`;
    resultDescription.textContent = match.description;
    scrollToElement(resultPanel);
    resultHeading.focus({ preventScroll: true });
};

const startQuiz = async () => {
    startButton.hidden = true;
    quizGame.hidden = false;
    quizStatus.textContent = "Loading your first question...";
    quizError.hidden = true;
    questionnaire.hidden = true;
    resultPanel.hidden = true;
    scrollToElement(quizGame);

    try {
        const data = await fetchQuizData();
        questions = data.questions;
        characters = data.characters;
        questionIndex = 0;
        selectedTraits = [];
        renderQuestion();
        scrollToElement(questionnaire);
        questionHeading.focus({ preventScroll: true });
    } catch (error) {
        console.error("Unable to start the Spider-Verse quiz.", error);
        quizStatus.textContent = "";
        quizErrorMessage.textContent =
            "The quiz could not be loaded. Check your connection and try again.";
        quizError.hidden = false;
    }
};

const returnToIntro = () => {
    questionIndex = 0;
    selectedTraits = [];
    quizGame.hidden = true;
    startButton.hidden = false;
    quizStatus.textContent = "";
    scrollToElement(quizIntro);
    startButton.focus({ preventScroll: true });
};

startButton.addEventListener("click", startQuiz);
retryButton.addEventListener("click", startQuiz);
retakeButton.addEventListener("click", returnToIntro);