const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const paginate = (query, { page = 1, limit = 20 }) => {
  const offset = (page - 1) * limit;
  return { query: `${query} LIMIT ? OFFSET ?`, params: [parseInt(limit), parseInt(offset)] };
};

const formatPaginationResponse = (data, { page, limit, total }) => ({
  data,
  pagination: {
    page: parseInt(page),
    limit: parseInt(limit),
    total,
    totalPages: Math.ceil(total / limit),
  },
});

module.exports = { asyncHandler, paginate, formatPaginationResponse };
