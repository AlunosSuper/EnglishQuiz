
import React, { useState } from 'react';
import { fetchDailyQuizQuestions } from './services/geminiService';
import { QuizQuestion, UserAnswer, GameState, AnswerFeedback, Difficulty } from './types';
import ProgressBar from './components/ProgressBar';
import { CheckCircleIcon, XCircleIcon, SparklesIcon } from './components/icons';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.Start);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedback>(AnswerFeedback.None);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>(Difficulty.Intermediate);

  const handleStartQuiz = async () => {
    setIsLoading(true);
    setError(null);
    setCurrentQuestionIndex(0);
    setUserAnswers([]);
    setSelectedAnswer(null);
    setFeedback(AnswerFeedback.None);

    try {
      const today = new Date().toISOString().split('T')[0];
      const storageKey = `dailyEnglishQuiz-${selectedDifficulty}`;
      const storedData = localStorage.getItem(storageKey);
      
      if (storedData) {
        const { date, questions: storedQuestions } = JSON.parse(storedData);
        if (date === today && storedQuestions.length > 0) {
          setQuestions(storedQuestions);
          setGameState(GameState.Playing);
          setIsLoading(false);
          return;
        }
      }

      const newQuestions = await fetchDailyQuizQuestions(selectedDifficulty);
      if (!newQuestions || newQuestions.length === 0) {
        throw new Error("The API returned no questions. Please try again.");
      }
      setQuestions(newQuestions);
      localStorage.setItem(storageKey, JSON.stringify({ date: today, questions: newQuestions }));
      setGameState(GameState.Playing);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unknown error occurred.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerSelect = (answer: string) => {
    if (feedback !== AnswerFeedback.None) return;
    setSelectedAnswer(answer);
  };

  const handleSubmitAnswer = () => {
    if (!selectedAnswer) return;

    const currentQuestion = questions[currentQuestionIndex];
    const isCorrect = selectedAnswer === currentQuestion.correctAnswer;

    setFeedback(isCorrect ? AnswerFeedback.Correct : AnswerFeedback.Incorrect);

    setUserAnswers(prev => [
      ...prev,
      {
        question: currentQuestion.question,
        selectedAnswer,
        correctAnswer: currentQuestion.correctAnswer,
        isCorrect,
      },
    ]);
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setFeedback(AnswerFeedback.None);
    } else {
      setGameState(GameState.Finished);
    }
  };

  const score = userAnswers.filter(answer => answer.isCorrect).length;

  const renderStartScreen = () => (
    <div className="text-center">
      <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-purple-400 to-indigo-500 text-transparent bg-clip-text">
        Daily English Quiz
      </h1>
      <p className="text-lg text-gray-300 mb-8">
        A new set of 6 questions every day to sharpen your mind.
      </p>

      <div className="my-10">
        <h2 className="text-xl text-gray-400 mb-4 font-semibold">Choose your difficulty</h2>
        <div className="flex justify-center items-center gap-2 md:gap-4 flex-wrap">
          {Object.values(Difficulty).map((level) => (
            <button
              key={level}
              onClick={() => setSelectedDifficulty(level)}
              className={`font-bold py-2 px-6 rounded-full text-lg transition duration-300 ease-in-out transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-indigo-400 ${
                selectedDifficulty === level
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
              }`}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
         <div className="flex justify-center items-center space-x-2">
            <div className="w-4 h-4 rounded-full bg-indigo-400 animate-pulse"></div>
            <div className="w-4 h-4 rounded-full bg-indigo-400 animate-pulse delay-200"></div>
            <div className="w-4 h-4 rounded-full bg-indigo-400 animate-pulse delay-400"></div>
            <span className="ml-2 text-gray-300">Generating your quiz...</span>
         </div>
      ) : error ? (
        <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg max-w-md mx-auto">
          <p className="font-bold">Oops! Something went wrong.</p>
          <p>{error}</p>
          <button onClick={handleStartQuiz} className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-md">Try Again</button>
        </div>
      ) : (
        <button
          onClick={handleStartQuiz}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-full text-xl transition duration-300 ease-in-out transform hover:scale-105 flex items-center justify-center mx-auto"
        >
          <SparklesIcon className="w-6 h-6 mr-2" />
          Start Quiz
        </button>
      )}
    </div>
  );

  const renderQuizScreen = () => {
    const currentQuestion = questions[currentQuestionIndex];
    if (!currentQuestion) return null;

    return (
      <div className="w-full max-w-2xl mx-auto p-4 md:p-8 bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl border border-gray-700">
        <ProgressBar current={currentQuestionIndex + 1} total={questions.length} />
        <div className="my-8">
          <h2 className="text-2xl md:text-3xl font-semibold text-gray-100 mb-6 text-center" dangerouslySetInnerHTML={{ __html: currentQuestion.question.replace(/___/g, '<span class="italic text-indigo-300">___</span>') }} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentQuestion.options.map((option, index) => {
              const isSelected = selectedAnswer === option;
              let buttonClass = "bg-gray-700 hover:bg-gray-600";
              if (feedback !== AnswerFeedback.None) {
                if (option === currentQuestion.correctAnswer) {
                  buttonClass = "bg-green-500/80 cursor-not-allowed";
                } else if (isSelected) {
                  buttonClass = "bg-red-500/80 cursor-not-allowed";
                } else {
                    buttonClass = "bg-gray-700/50 cursor-not-allowed";
                }
              } else if (isSelected) {
                buttonClass = "bg-indigo-600 ring-2 ring-indigo-300";
              }
              
              return (
                <button
                  key={index}
                  onClick={() => handleAnswerSelect(option)}
                  disabled={feedback !== AnswerFeedback.None}
                  className={`w-full p-4 rounded-lg text-left text-lg transition duration-200 ${buttonClass}`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>
        
        {feedback === AnswerFeedback.None ? (
          <button
            onClick={handleSubmitAnswer}
            disabled={!selectedAnswer}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-lg text-xl transition duration-300 disabled:bg-gray-600 disabled:cursor-not-allowed"
          >
            Submit
          </button>
        ) : (
          <div className="text-center">
            {feedback === AnswerFeedback.Correct && (
                <div className="flex items-center justify-center text-green-400 text-xl font-semibold mb-4">
                    <CheckCircleIcon className="w-8 h-8 mr-2" />
                    Correct! Well done.
                </div>
            )}
            {feedback === AnswerFeedback.Incorrect && (
                 <div className="flex flex-col items-center justify-center text-red-400 text-xl font-semibold mb-4">
                    <div className="flex items-center">
                       <XCircleIcon className="w-8 h-8 mr-2" />
                       Not quite.
                    </div>
                    <p className="text-base mt-2 text-gray-300">The correct answer was: <strong className="text-green-400">{currentQuestion.correctAnswer}</strong></p>
                </div>
            )}
            <button
              onClick={handleNextQuestion}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg text-xl transition duration-300"
            >
              {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'Show Results'}
            </button>
          </div>
        )}
      </div>
    );
  };
  
  const renderFinishedScreen = () => (
    <div className="w-full max-w-2xl mx-auto p-8 bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl border border-gray-700 text-center">
      <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-purple-400 to-indigo-500 text-transparent bg-clip-text">Quiz Complete!</h2>
      <p className="text-2xl text-gray-200 mb-6">
        Your score: <span className="font-bold text-green-400">{score}</span> / {questions.length}
      </p>
      
      <div className="my-8 text-left space-y-4">
        <h3 className="text-xl font-semibold border-b border-gray-600 pb-2 mb-4">Review Your Answers</h3>
        {userAnswers.map((answer, index) => (
          <div key={index} className="p-3 bg-gray-900/50 rounded-lg">
            <p className="font-medium text-gray-300">{index + 1}. {answer.question}</p>
            <p className={`mt-1 ${answer.isCorrect ? 'text-green-400' : 'text-red-400'}`}>
              Your answer: {answer.selectedAnswer} {answer.isCorrect ? <CheckCircleIcon className="inline w-5 h-5 ml-1" /> : <XCircleIcon className="inline w-5 h-5 ml-1" />}
            </p>
            {!answer.isCorrect && (
              <p className="text-green-400 mt-1">Correct answer: {answer.correctAnswer}</p>
            )}
          </div>
        ))}
      </div>
      <button
        onClick={() => setGameState(GameState.Start)}
        className="mt-6 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-full text-lg transition duration-300"
      >
        Play Again
      </button>
      <p className="text-sm text-gray-400 mt-6">Come back tomorrow for a new set of questions!</p>
    </div>
  );

  return (
    <main className="min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 via-indigo-900/50 to-gray-900">
      {gameState === GameState.Start && renderStartScreen()}
      {gameState === GameState.Playing && renderQuizScreen()}
      {gameState === GameState.Finished && renderFinishedScreen()}
    </main>
  );
};

export default App;
