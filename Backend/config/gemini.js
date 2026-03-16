const { GoogleGenerativeAI } = require('@google/generative-ai');

let genAI = null;

const initGemini = () => {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return genAI;
};

const getModel = (modelName) => {
  if (!genAI) throw new Error('Gemini not initialized. Set GEMINI_API_KEY in .env');
  return genAI.getGenerativeModel({
    model: modelName || process.env.GEMINI_MODEL || 'gemini-1.5-flash',
  });
};

module.exports = { initGemini, getModel };
