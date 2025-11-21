function forbidden(message = 'Forbidden') {
  const error = new Error(message);
  error.status = 403;
  return error;
}

exports.assertBusinessWriteAccess = (req, targetUniversityId) => {
  const role = req.user?.role;
  if (role !== 'DATA_ENTRY') {
    throw forbidden('Only data-entry users can modify business records.');
  }
  const currentUniversityId = req.user?.universityId;
  if (!currentUniversityId) {
    throw forbidden('Account is missing university scope.');
  }
  if (targetUniversityId && targetUniversityId !== currentUniversityId) {
    throw forbidden('You can only modify data for your university.');
  }
};

exports.scopedUniversityWhere = (req, overrides = {}) => {
  if (req.user?.role === 'SUPER_ADMIN') return overrides;
  return { ...overrides, universityId: req.user?.universityId };
};
