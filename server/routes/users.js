const express = require('express');
const router = express.Router();
const { getUsers, getUserById, updateUser, getFacultyList } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/faculty', getFacultyList);
router.get('/', authorize('admin', 'staff'), getUsers);
router.get('/:id', authorize('admin', 'staff'), getUserById);
router.put('/:id', authorize('admin'), updateUser);

module.exports = router;
