const Joi = require('joi');

const decisionSchema = Joi.object({
  comments: Joi.string().max(2000).allow('', null),
});

module.exports = { decisionSchema };
