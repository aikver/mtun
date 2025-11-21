const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authenticate } = require('../middleware/authMiddleware');
const { permit } = require('../middleware/roleMiddleware');
const controller = require('../controllers/documentsController');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, uploadDir); },
  filename: function (req, file, cb) {
    const unique = Date.now() + '-' + Math.round(Math.random()*1e9);
    const ext = path.extname(file.originalname);
    cb(null, unique + ext);
  }
});

const upload = multer({ storage });

router.use(authenticate);

router.get('/', permit('SUPER_ADMIN', 'DEAN', 'DATA_ENTRY', 'VIEWER'), controller.list);
router.post('/upload', permit('DATA_ENTRY'), upload.single('file'), (req, res, next) => controller.saveMeta({ file: req.file, req }, res, next));
router.delete('/:id', permit('DATA_ENTRY'), controller.remove);

module.exports = router;
