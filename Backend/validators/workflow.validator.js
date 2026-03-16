const Joi = require('joi');

const createTemplateSchema = Joi.object({
  name: Joi.string().max(150).required(),
  description: Joi.string().max(2000).allow('', null),
  steps: Joi.array().items(
    Joi.object({
      step: Joi.number().integer().min(1).required(),
      name: Joi.string().max(150).required(),
      required_role: Joi.string().valid('admin', 'manager', 'reviewer').required(),
      required_approvals: Joi.number().integer().min(1).default(1),
    })
  ).min(1).required(),
});

const startWorkflowSchema = Joi.object({
  document_id: Joi.number().integer().min(1).required(),
  template_id: Joi.number().integer().min(1).required(),
});

module.exports = { createTemplateSchema, startWorkflowSchema };
