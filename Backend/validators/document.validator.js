const Joi = require('joi');

const uploadSchema = Joi.object({
  title: Joi.string().max(255).allow('', null),
  description: Joi.string().max(2000).allow('', null),
  document_type: Joi.string().valid('invoice', 'contract', 'receipt', 'report', 'general').default('general'),
});

const updateSchema = Joi.object({
  title: Joi.string().max(255),
  description: Joi.string().max(2000).allow('', null),
});

const extractSchema = Joi.object({
  document_type: Joi.string().valid('invoice', 'contract', 'receipt', 'report', 'general').default('general'),
});

const listQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().valid('uploaded', 'parsing', 'parsed', 'extraction_failed', 'in_review', 'approved', 'rejected', 'archived'),
  search: Joi.string().max(255),
});

module.exports = { uploadSchema, updateSchema, extractSchema, listQuerySchema };
