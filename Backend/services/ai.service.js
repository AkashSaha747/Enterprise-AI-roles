const { getModel } = require('../config/gemini');
const logger = require('../utils/logger');

const EXTRACTION_PROMPTS = {
  invoice: `Extract the following fields as JSON from this invoice text:
- invoice_number, date, due_date, vendor_name, vendor_address
- bill_to_name, bill_to_address
- line_items (array of {description, quantity, unit_price, amount})
- subtotal, tax, total, currency, payment_terms
Return ONLY valid JSON. No explanations or markdown.`,

  contract: `Extract the following fields as JSON from this contract text:
- contract_title, contract_number, effective_date, expiration_date
- party_a (name, address), party_b (name, address)
- key_terms (array of strings), payment_terms, termination_clause
- signatures (array of {name, title, date})
Return ONLY valid JSON. No explanations or markdown.`,

  receipt: `Extract the following fields as JSON from this receipt text:
- store_name, store_address, date, time
- items (array of {name, quantity, price})
- subtotal, tax, total, payment_method
Return ONLY valid JSON. No explanations or markdown.`,

  report: `Analyze this spreadsheet/tabular data and extract structured insights as JSON:
- document_type (e.g. "task_tracker", "financial_report", "inventory", etc.)
- title (inferred title of this dataset)
- total_records (number of data rows)
- columns (array of column names found)
- summary (2-3 sentence description of what this data contains)
- key_metrics (object with any totals, counts, averages, or breakdowns you can identify)
- status_breakdown (object counting records by status if a status column exists)
- date_range (earliest and latest dates found, if any)
- top_categories (top 5 most frequent values in key categorical columns)
- sample_records (first 3 rows as array of objects)
Return ONLY valid JSON. No explanations or markdown.`,

  general: `Analyze this document and extract all key structured data as JSON.
Identify the document type and extract relevant fields like:
- document_type, title, date, parties involved
- key data points, amounts, dates, references
- summary of the document content
Return ONLY valid JSON. No explanations or markdown.`,
};

const AIService = {
  async extractDocumentData(parsedText, documentType = 'general') {
    const model = getModel();

    // Auto-detect spreadsheet data and use report prompt
    let effectiveType = documentType;
    if (documentType === 'general' && (
      parsedText.includes(',') && parsedText.split('\n')[0].split(',').length >= 3
    )) {
      effectiveType = 'report';
      logger.info('Auto-detected tabular/CSV data, using report prompt');
    }

    const promptTemplate = EXTRACTION_PROMPTS[effectiveType] || EXTRACTION_PROMPTS.general;
    const truncatedText = parsedText.substring(0, 30000);
    const fullPrompt = `${promptTemplate}\n\nDocument text:\n${truncatedText}`;

    logger.info(`Starting AI extraction (type: ${effectiveType}, text length: ${parsedText.length})`);

    try {
      const result = await model.generateContent(fullPrompt);
      const responseText = result.response.text();

      logger.info(`Gemini raw response length: ${responseText.length}`);

      // Parse JSON from response (Gemini sometimes wraps in ```json blocks)
      const jsonStr = responseText
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();

      const extracted = JSON.parse(jsonStr);

      logger.info('AI extraction completed successfully');
      return {
        data: extracted,
        model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
        prompt: promptTemplate,
      };
    } catch (err) {
      logger.error(`AI extraction error: ${err.message}`);
      logger.error(`AI extraction stack: ${err.stack}`);
      throw err;
    }
  },

  getAvailableTypes() {
    return Object.keys(EXTRACTION_PROMPTS);
  },
};

module.exports = AIService;
